import { pgTable, text, uuid, integer, primaryKey, uniqueIndex } from "drizzle-orm/pg-core";
import { audit } from "./utils";

const tableName = "dummies";

export const dummies = pgTable(
    tableName,
    {
        id: integer().generatedAlwaysAsIdentity(),
        uuid: uuid().notNull().unique(`${tableName}_uuid_uq`),
        value: text().notNull(),
        ...audit,
    },
    (table) => [
        primaryKey({
            name: `${tableName}_pk`,
            columns: [table.id],
        }),
        uniqueIndex(`${tableName}_uuid_idx`).on(table.uuid),
    ],
);
