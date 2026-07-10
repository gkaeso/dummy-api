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

const DB_NAME = process.env.DATABASE_NAME as string;
const DB_USER = process.env.DATABASE_USER as string;
const DB_PASSWORD = process.env.DATABASE_PASSWORD as string;

let container: StartedPostgreSqlContainer | undefined;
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

    const connectionString = container.getConnectionUri().replace('postgres:postgres@', `${DB_USER}:${DB_PASSWORD}@`);
    dbConnection = new Pool({ connectionString });

    console.log(`Started database test container: ${connectionString}`);
});

after(async () => {
    dbConnection?.end();
    await container?.stop();
    console.log("Stopping database test container...");
});

describe('DummyIntegration', () => {

    let dbTest: AppDatabase;
    let api: AnyElysia;

    const url = 'http://localhost/dummies';

    before(async () => {
        dbTest = drizzle(dbConnection!, {
            casing: 'snake_case',
        });
        await migrate(dbTest, { migrationsFolder: 'src/db/migrations' });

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
            const response = await api.handle(new Request(url));

            assert.equal(response.status, 200);

            const dummies = await response.json();
            assert.equal(dummies.length, 0);
        });

        it('should create', async () => {
            const dummyCreate: DummyCreate = { value: 'one' };

            const response = await api.handle(new Request(url, {
                method: 'POST',
                body: JSON.stringify(dummyCreate),
            }));

            assert.equal(response.status, 201);

            dummy = await response.json();
            assert(dummy.id);
            assert.partialDeepStrictEqual(dummy, dummyCreate);
        });

        it('should have objects', async () => {
            const response = await api.handle(new Request(url));

            assert.equal(response.status, 200);

            const dummies = await response.json();
            assert.equal(dummies.length, 1);
            assert.deepEqual(dummies[0], dummy);
        });

        it('should be able to fetch object', async () => {
            const response = await api.handle(new Request(`${url}/${dummy.id}`));

            assert.equal(response.status, 200);
            assert.deepEqual(await response.json(), dummy);
        });

        it('should be able to update object', async () => {
            const updatedDummy = { ...dummy, value: 'two' };
            const response = await api.handle(new Request(`${url}/${dummy.id}`, {
                method: 'PUT',
                body: JSON.stringify(updatedDummy),
            }));

            assert.equal(response.status, 200);
            assert.deepEqual(await response.json(), updatedDummy);
        });

        it('should delete object', async () => {
            const response = await api.handle(new Request(`${url}/${dummy.id}`, {
                method: 'DELETE',
            }));

            assert.equal(response.status, 204);
        });

        it('should no longer be able to fetch object', async () => {
            const response = await api.handle(new Request(`${url}/${dummy.id}`));

            assert.equal(response.status, 404);
        });

        it('should have no objects', async () => {
            const response = await api.handle(new Request(url));

            assert.equal(response.status, 200);

            const dummies = await response.json();
            assert.equal(dummies.length, 0);
        });

    });

    it('when delete, should return 204 even if the resource does not exist', async () => {
        const response = await api.handle(new Request(`${url}/${crypto.randomUUID()}`, {
            method: 'DELETE',
        }));

        assert.equal(response.status, 204);
    });

    it('when get, should return 404 if the resource does not exist', async () => {
        const response = await api.handle(new Request(`${url}/${crypto.randomUUID()}`, {
            method: 'GET',
        }));

        assert.equal(response.status, 404);
    });

    it('when put, should return 404 if the resource does not exist', async () => {
        const response = await api.handle(new Request(`${url}/${crypto.randomUUID()}`, {
            method: 'PUT',
            body: JSON.stringify({ value: 'one' })
        }));

        assert.equal(response.status, 404);
    });

});
