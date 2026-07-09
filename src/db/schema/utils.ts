import { timestamp } from "drizzle-orm/pg-core/columns/timestamp";

export const audit = {
    createdAt: timestamp().notNull().defaultNow(),
    updatedAt: timestamp()
        .notNull()
        .defaultNow()
        .$onUpdate(() => new Date()),
};
