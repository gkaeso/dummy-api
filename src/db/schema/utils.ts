import { sql } from "drizzle-orm";
import { PgPolicy, pgPolicy } from "drizzle-orm/pg-core";
import { timestamp } from "drizzle-orm/pg-core/columns/timestamp";

export const audit = {
    createdAt: timestamp().notNull().defaultNow(),
    updatedAt: timestamp()
        .notNull()
        .defaultNow()
        .$onUpdate(() => new Date()),
};

export const PG_CURRENT_TENANT = 'app.current_tenant_id';

export const tenancyPolicy = (tableName: string): PgPolicy =>
    pgPolicy(`tenancy_policy_${tableName}`, {
        as: "permissive",
        for: "all",
        to: [process.env.DATABASE_USER!],
        using: sql`tenant_id = current_setting(${PG_CURRENT_TENANT}, true)`,
        withCheck: sql`tenant_id = current_setting(${PG_CURRENT_TENANT}, true)`,
    });
