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
  ownerHash: text("owner_hash").notNull().default(""),
  visibility: text("visibility").notNull().default("private"),
  status: text("status").notNull().default("ready"),
});

export const usageEventsSqlite = sqliteTable("usage_events", {
  id: text("id").primaryKey(),
  auditId: text("audit_id").notNull(),
  createdAt: text("created_at").notNull(),
  agent: text("agent").notNull(),
  model: text("model").notNull(),
  inputTokens: integer("input_tokens").notNull(),
  outputTokens: integer("output_tokens").notNull(),
  totalTokens: integer("total_tokens").notNull(),
  latencyMs: integer("latency_ms").notNull(),
  ok: integer("ok").notNull(),
  note: text("note").notNull(),
});
