import { integer, pgTable, text } from "drizzle-orm/pg-core";

export const audits = pgTable("audits", {
  id: text("id").primaryKey(),
  createdAt: text("created_at").notNull(),
  mode: text("mode").notNull(),
  destination: text("destination").notNull(),
  applicantName: text("applicant_name").notNull(),
  score: integer("score").notNull(),
  engine: text("engine").notNull(),
  payload: text("payload").notNull(),
});
