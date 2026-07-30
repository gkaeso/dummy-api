import { it, after, before, describe } from 'node:test';
import assert from "node:assert/strict";
import { PostgreSqlContainer, StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { Pool } from 'pg';
import { AppDatabase, PgDummyRepository } from '../../src/db/database';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Dummy, DummyCreate, DummyService } from '../../src/core/dummies';
import Elysia, { AnyElysia } from 'elysia';
import { dummiesRoutes } from '../../src/routes/dummies';
import { dummies } from '../../src/db/schema/dummies';
import path from 'node:path';
import { withContext } from '../../src/core/context';

const DB_NAME = process.env.DATABASE_NAME as string;
const DB_USER = process.env.DATABASE_USER as string;
const DB_PASSWORD = process.env.DATABASE_PASSWORD as string;

let container: StartedPostgreSqlContainer | undefined;
let migrationConnection: Pool | undefined;
let dbConnection: Pool | undefined;

before(async () => {
    container = await new PostgreSqlContainer("postgres:16-alpine")
        .withDatabase(DB_NAME)
        .withUser('postgres') // is overriden by testcontainers
        .withPassword(DB_PASSWORD)
        .withCopyFilesToContainer([
            {
                source: path.resolve(__dirname, './setup-database.sql'),
                target: '/docker-entrypoint-initdb.d/setup-database.sql',
            },
        ])
        .start();

    const migrationConnectionString = container.getConnectionUri();
    migrationConnection = new Pool({ connectionString: migrationConnectionString });

    const connectionString = new URL(migrationConnectionString);
    connectionString.username = DB_USER;
    connectionString.password = DB_PASSWORD;
    dbConnection = new Pool({ connectionString: connectionString.toString() });

    console.log(`Started database test container: ${connectionString.toString()}`);
});

after(async () => {
    migrationConnection?.end();
    dbConnection?.end();
    await container?.stop();

    console.log("Stopping database test container...");
});

describe('DummyIntegration', () => {

    let dbTest: AppDatabase;
    let api: AnyElysia;

    const url = 'http://localhost/dummies';
    const tenantId = crypto.randomUUID();

    before(async () => {
        const migrationDb = drizzle(migrationConnection!, {
            casing: 'snake_case',
        });
        await migrate(migrationDb, { migrationsFolder: 'src/db/migrations' });
        await migrationConnection!.query(`GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO ${DB_USER}`);
        await migrationConnection!.query(`GRANT USAGE, SELECT, UPDATE ON ALL SEQUENCES IN SCHEMA public TO ${DB_USER}`);

        dbTest = drizzle(dbConnection!, {
            casing: 'snake_case',
        });

        const service = new DummyService(new PgDummyRepository(dbTest));

        api = new Elysia()
            .onRequest(({ request }) => {
                if (request.method === 'POST' || request.method === 'PUT') {
                    request.headers.set('content-type', 'application/json');
                };
            })
            .use(dummiesRoutes(service));
    });

    describe('Scenario - happy path', () => {

        let dummy: Dummy;

        after(async () => {
            await dbTest.delete(dummies).execute();
        });

        it('should have no objects', async () => {
            const response = await withContext({ tenantId }, () => api.handle(new Request(url)));

            assert.equal(response.status, 200);

            const dummies = await response.json();
            assert.equal(dummies.length, 0);
        });

        it('should create', async () => {
            const dummyCreate: DummyCreate = { value: 'one' };

            const response = await withContext({ tenantId }, () => api.handle(new Request(url, {
                method: 'POST',
                body: JSON.stringify(dummyCreate),
            })));

            assert.equal(response.status, 201);

            dummy = await response.json();
            assert(dummy.id);
            assert.partialDeepStrictEqual(dummy, dummyCreate);
        });

        it('should have objects', async () => {
            const response = await withContext({ tenantId }, () => api.handle(new Request(url)));

            assert.equal(response.status, 200);

            const dummies = await response.json();
            assert.equal(dummies.length, 1);
            assert.deepEqual(dummies[0], dummy);
        });

        it('should be able to fetch object', async () => {
            const response = await withContext({ tenantId }, () => api.handle(new Request(`${url}/${dummy.id}`)));

            assert.equal(response.status, 200);
            assert.deepEqual(await response.json(), dummy);
        });

        it('should be able to update object', async () => {
            const updatedDummy = { ...dummy, value: 'two' };

            const response = await withContext({ tenantId }, () => api.handle(new Request(`${url}/${dummy.id}`, {
                method: 'PUT',
                body: JSON.stringify(updatedDummy),
            })));

            assert.equal(response.status, 200);
            assert.deepEqual(await response.json(), updatedDummy);
        });

        it('should delete object', async () => {
            const response = await withContext({ tenantId }, () => api.handle(new Request(`${url}/${dummy.id}`, {
                method: 'DELETE',
            })));

            assert.equal(response.status, 204);
        });

        it('should no longer be able to fetch object', async () => {
            const response = await withContext({ tenantId }, () => api.handle(new Request(`${url}/${dummy.id}`)));

            assert.equal(response.status, 404);
        });

        it('should have no objects', async () => {
            const response = await withContext({ tenantId }, () => api.handle(new Request(`${url}`)));

            assert.equal(response.status, 200);

            const dummies = await response.json();
            assert.equal(dummies.length, 0);
        });

    });

    describe('Scenario - Isolated data', () => {

        let dummy1: Dummy;

        const tenant1Id = crypto.randomUUID();
        const tenant2Id = crypto.randomUUID();

        before(async () => {
            const response = await withContext({ tenantId: tenant1Id }, () => api.handle(new Request(url, {
                method: 'POST',
                body: JSON.stringify({ value: 'tenant1-data' }),
            })));

            assert.equal(response.status, 201);
            dummy1 = await response.json();
        });

        after(async () => {
            await dbTest.delete(dummies).execute();
        });

        it('should not fetch irrelevant objects', async () => {
            const response = await withContext({ tenantId: tenant2Id }, () => api.handle(new Request(url)));

            assert.equal(response.status, 200);

            const dummies = await response.json();
            assert.equal(dummies.length, 0);
        });

        it('when fetching irrelevant object, should return 404', async () => {
            const response = await withContext({ tenantId: tenant2Id }, () => api.handle(new Request(`${url}/${dummy1.id}`)));

            assert.equal(response.status, 404);
        });

        it('when updating irrelevant object, should return 404', async () => {
            const response = await withContext({ tenantId: tenant2Id }, () => api.handle(new Request(`${url}/${dummy1.id}`, {
                method: 'PUT',
                body: JSON.stringify({ value: 'aaa' }),
            })));

            assert.equal(response.status, 404);
        });

        it('when deleting irrelevant object, should return 404 but not delete anything', async () => {
            const response = await withContext({ tenantId: tenant2Id }, () => api.handle(new Request(`${url}/${dummy1.id}`, {
                method: 'DELETE',
            })));
            assert.equal(response.status, 204);

            const d: Dummy = await withContext({ tenantId: tenant1Id }, () => api.handle(new Request(`${url}/${dummy1.id}`)))
                .then(r => r.json());

            assert.deepStrictEqual(d, dummy1);
        });

        it('when create, should only fetch relevant object', async () => {
            const dummy2 = await withContext({ tenantId: tenant2Id }, () => api.handle(new Request(url, {
                method: 'POST',
                body: JSON.stringify({ value: 'tenant2-data' }),
            })))
                .then(r => r.json());

            const dummies: Dummy[] = await withContext({ tenantId: tenant2Id }, () => api.handle(new Request(url)))
                .then(r => r.json());

            assert.equal(dummies.length, 1);
            assert.deepStrictEqual(dummies[0], dummy2);
        });
    })

    it('when delete, should return 204 even if the resource does not exist', async () => {
        const response = await withContext({ tenantId }, () => api.handle(new Request(`${url}/${crypto.randomUUID()}`, {
            method: 'DELETE',
        })));

        assert.equal(response.status, 204);
    });

    it('when get, should return 404 if the resource does not exist', async () => {
        const response = await withContext({ tenantId }, () => api.handle(new Request(`${url}/${crypto.randomUUID()}`)));

        assert.equal(response.status, 404);
    });

    it('when put, should return 404 if the resource does not exist', async () => {
        const response = await withContext({ tenantId }, () => api.handle(new Request(`${url}/${crypto.randomUUID()}`, {
            method: 'PUT',
            body: JSON.stringify({ value: 'one' }),
        })));

        assert.equal(response.status, 404);
    });

});
