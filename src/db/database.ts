import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { Dummy, DummyCreate } from "../core/dummies";
import { ResourceNotFoundError } from '../core/errors';
import { eq, sql } from 'drizzle-orm';
import { dummies } from './schema/dummies';
import { getContext } from '../core/context';
import { PG_CURRENT_TENANT } from './schema/utils';

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
});

export const db = drizzle(pool, {
    casing: 'snake_case',
});
export type AppDatabase = typeof db;

type AnyPgTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

abstract class PgRepository {

    protected constructor(
        protected readonly db: AppDatabase,
    ) { }

    protected async withTenant<T>(func: (tx: AnyPgTransaction, tenantId: string) => T): Promise<T> {
        return this.db.transaction(async (tx) => {
            const { tenantId } = getContext();
            await tx.execute(sql`SELECT set_config(${PG_CURRENT_TENANT}, ${tenantId}, true)`); // request scoped
            return func(tx, tenantId);
        });
    }

}

export interface DummyRepository {
    /**
     * Finds all dummies
     * @returns all dummies
     * @throws @see InvalidContextError if no context
     */
    findAll: () => Promise<Dummy[]>;
    /**
     * Finds a dummy by its logical identifier
     * @param id the dummy identifier
     * @returns the dummy if it exists; else null
     * @throws @see InvalidContextError if no context
     */
    findById: (id: string) => Promise<Dummy | null>;
    /**
     * Creates a dummy
     * @param dummy the dummy to create
     * @returns the created dummy
     * @throws @see InvalidContextError if no context
     */
    create(dummy: DummyCreate): Promise<Dummy>;
    /**
     * Updates a dummy
     * @param dummy updates the dummy
     * @returns the updated dummy
     * @throws @see ResourceNotFoundError if the dummy does not exist
     * @throws @see InvalidContextError if no context
     */
    update: (dummy: Dummy) => Promise<Dummy>;
    /**
     * Deletes a dummy by its logical identifier
     * @param id the dummy identifier
     * @throws @see InvalidContextError if no context
     */
    deleteById: (id: string) => Promise<void>;
}

export class PgDummyRepository extends PgRepository implements DummyRepository {

    constructor(
        db: AppDatabase,
    ) {
        super(db);
    }

    async findAll(): Promise<Dummy[]> {
        return await this.withTenant(tx => tx.select().from(dummies).execute()
            .then(dbDummies => dbDummies.map(d => mapToDummy(d))));
    }

    async findById(id: string): Promise<Dummy | null> {
        return this.withTenant(tx => tx
            .select().from(dummies).where(eq(dummies.uuid, id))
            .execute()
            .then(([dbDummy]) => dbDummy ? mapToDummy(dbDummy) : null));
    }

    async create(dummy: DummyCreate): Promise<Dummy> {
        return this.withTenant((tx, tenantId) => tx
            .insert(dummies).values({ uuid: crypto.randomUUID(), value: dummy.value, tenantId })
            .returning()
            .then(([dbDummy]) => mapToDummy(dbDummy!)));
    }

    async update(dummy: Dummy): Promise<Dummy> {
        return this.withTenant(tx => tx
            .update(dummies).set({ value: dummy.value })
            .where(eq(dummies.uuid, dummy.id)).returning()
            .then(([dbDummy]) => {
                if (!dbDummy) {
                    throw new ResourceNotFoundError();
                }
                return mapToDummy(dbDummy!);
            }));
    }

    async deleteById(id: string): Promise<void> {
        await this.withTenant(tx => tx
            .delete(dummies).where(eq(dummies.uuid, id))
            .execute());
    }

}

type DbDummy = typeof dummies.$inferSelect;

const mapToDummy = (dbDummy: DbDummy): Dummy => ({
    id: dbDummy.uuid,
    value: dbDummy.value,
});

export class InMemoryDummyRepository implements DummyRepository {

    private readonly cache = new Map<string, Dummy>();

    async findAll(): Promise<Dummy[]> {
        return Array.from(this.cache.values());
    }

    async findById(id: string): Promise<Dummy | null> {
        return this.cache.get(id) ?? null;
    }

    async create(value: DummyCreate): Promise<Dummy> {
        const dummy: Dummy = {
            ...value,
            id: crypto.randomUUID(),
        };
        this.cache.set(dummy.id, dummy);
        return dummy;
    }

    async update(dummy: Dummy): Promise<Dummy> {
        if (!this.cache.has(dummy.id)) {
            throw new ResourceNotFoundError();
        }
        this.cache.set(dummy.id, dummy);
        return dummy;
    }

    async deleteById(id: string): Promise<void> {
        this.cache.delete(id);
    }

}
