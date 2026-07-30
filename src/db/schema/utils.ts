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

export const tenancyPolicy = (tableName: string): PgPolicy =>
    pgPolicy(`tenancy_policy_${tableName}`, {
        as: "permissive",
        for: "all",
        to: [process.env.DATABASE_USER!],
        using: sql`tenant_id = current_setting('current_tenant_id', true)`,
        withCheck: sql`tenant_id = current_setting('current_tenant_id', true)`,
    });
