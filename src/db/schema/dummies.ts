import { pgTable, text, uuid, integer, primaryKey, uniqueIndex } from "drizzle-orm/pg-core";
import { audit, tenancyPolicy } from "./utils";

const tableName = "dummies";

export const dummies = pgTable(
    tableName,
    {
        id: integer().generatedAlwaysAsIdentity(),
        uuid: uuid().notNull().unique(`${tableName}_uuid_uq`),
        value: text().notNull(),
        tenantId: text().notNull(),
        ...audit,
    },
    (table) => [
        primaryKey({
            name: `${tableName}_pk`,
            columns: [table.tenantId, table.id],
        }),
        uniqueIndex(`${tableName}_uuid_idx`).on(table.uuid),
        tenancyPolicy(tableName),
    ],
);
