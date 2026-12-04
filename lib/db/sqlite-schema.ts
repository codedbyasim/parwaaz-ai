import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const auditsSqlite = sqliteTable("audits", {
  id: text("id").primaryKey(),
  createdAt: text("created_at").notNull(),
  mode: text("mode").notNull(),
  destination: text("destination").notNull(),
  applicantName: text("applicant_name").notNull(),
  score: integer("score").notNull(),
  engine: text("engine").notNull(),
  payload: text("payload").notNull(),
});
