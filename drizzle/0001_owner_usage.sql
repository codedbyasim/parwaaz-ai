ALTER TABLE "audits" ADD COLUMN IF NOT EXISTS "owner_hash" text DEFAULT '' NOT NULL;
--> statement-breakpoint
ALTER TABLE "audits" ADD COLUMN IF NOT EXISTS "visibility" text DEFAULT 'private' NOT NULL;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "usage_events" (
  "id" text PRIMARY KEY NOT NULL,
  "audit_id" text NOT NULL,
  "created_at" text NOT NULL,
  "agent" text NOT NULL,
  "model" text NOT NULL,
  "input_tokens" integer NOT NULL,
  "output_tokens" integer NOT NULL,
  "total_tokens" integer NOT NULL,
  "latency_ms" integer NOT NULL,
  "ok" integer NOT NULL,
  "note" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "rate_buckets" (
  "id" text PRIMARY KEY NOT NULL,
  "hits" integer NOT NULL,
  "reset_at" text NOT NULL
);
