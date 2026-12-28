import {sqliteTable, text, integer} from "drizzle-orm/sqlite-core";
export const libraries=sqliteTable("libraries",{
 owner:text("owner").primaryKey(),
 revision:integer("revision").notNull(),
 catalog:text("catalog").notNull(),
});
