CREATE TABLE IF NOT EXISTS "audits" (
  "id" text PRIMARY KEY NOT NULL,
  "created_at" text NOT NULL,
  "mode" text NOT NULL,
  "destination" text NOT NULL,
  "applicant_name" text NOT NULL,
  "score" integer NOT NULL,
  "engine" text NOT NULL,
  "payload" text NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "audits_created_at_idx" ON "audits" ("created_at");
