import { it, after, before, describe } from 'node:test';
import assert from "node:assert/strict";
import { PostgreSqlContainer, StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { Pool } from 'pg';

const DB_NAME = process.env.DATABASE_NAME as string;
const DB_PASSWORD = process.env.DATABASE_PASSWORD as string;

let container: StartedPostgreSqlContainer | undefined;
let dbConnection: Pool | undefined;

before(async () => {
    console.log("Starting database test container...");

    container = await new PostgreSqlContainer("postgres:16-alpine")
        .withDatabase(DB_NAME)
        .withUser('postgres') // is overriden by testcontainers
        .withPassword(DB_PASSWORD)
        .start();

    const connectionString = container.getConnectionUri();
    dbConnection = new Pool({ connectionString });

    console.log(`Database ready at: ${connectionString}`);
});

after(async () => {
    dbConnection?.end();
    await container?.stop();
    console.log("Stopping test container...");
});

describe('Database connection', () => {

    it('should be correct connection string', async () => {
        const connectionString = container?.getConnectionUri();
        const regex = /^postgres:\/\/test:dummy_password@localhost:\d+\/dummy_test$/; // testcontainers overrides any given user name by 'test'
        assert(regex.test(connectionString!));
    });

    it('simple query should work', async () => {
        const pool = new Pool({
            connectionString: container?.getConnectionUri(),
        });

        try {
            const { rows } = await pool.query('select current_database() as db');
            assert.equal(rows[0].db, DB_NAME);
        }
        finally {
            await pool.end();
        }
    });

});
