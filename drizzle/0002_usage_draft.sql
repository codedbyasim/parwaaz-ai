ALTER TABLE "audits" ADD COLUMN IF NOT EXISTS "status" text DEFAULT 'ready' NOT NULL;
--> statement-breakpoint
ALTER TABLE "usage_events" ALTER COLUMN "id" TYPE text;
--> statement-breakpoint
ALTER TABLE "usage_events" ALTER COLUMN "audit_id" TYPE text;
