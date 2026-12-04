import { createHash } from "node:crypto";
import path from "node:path";
import { desc, eq, sql } from "drizzle-orm";
import type { AuditPayload, AuditSummary, ModelCall } from "@/lib/domain";
import { dataDir } from "@/lib/data-dir";
import { audits, usageEvents } from "@/lib/db/schema";
import { auditsSqlite, usageEventsSqlite } from "@/lib/db/sqlite-schema";
import { maskPii, RETENTION_DAYS } from "@/lib/security";

const CREATE_AUDITS = `
CREATE TABLE IF NOT EXISTS audits (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  mode TEXT NOT NULL,
  destination TEXT NOT NULL,
  applicant_name TEXT NOT NULL,
  score INTEGER NOT NULL,
  engine TEXT NOT NULL,
  payload TEXT NOT NULL,
  owner_hash TEXT NOT NULL DEFAULT '',
  visibility TEXT NOT NULL DEFAULT 'private'
)`;

const CREATE_USAGE = `
CREATE TABLE IF NOT EXISTS usage_events (
  id TEXT PRIMARY KEY,
  audit_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  agent TEXT NOT NULL,
  model TEXT NOT NULL,
  input_tokens INTEGER NOT NULL,
  output_tokens INTEGER NOT NULL,
  total_tokens INTEGER NOT NULL,
  latency_ms INTEGER NOT NULL,
  ok INTEGER NOT NULL,
  note TEXT NOT NULL
)`;

const CREATE_RATES = `
CREATE TABLE IF NOT EXISTS rate_buckets (
  id TEXT PRIMARY KEY,
  hits INTEGER NOT NULL,
  reset_at TEXT NOT NULL
)`;

type AuditRow = {
  id: string;
  createdAt: string;
  mode: string;
  destination: string;
  applicantName: string;
  score: number;
  engine: string;
  payload: string;
  ownerHash: string;
  visibility: string;
};

type Driver = {
  kind: "postgres" | "sqlite";
  insertAudit: (row: AuditRow) => Promise<void>;
  getAudit: (id: string) => Promise<AuditRow | null>;
  listAudits: (ownerHash: string, limit: number) => Promise<AuditRow[]>;
  deleteAudit: (id: string, ownerHash: string) => Promise<boolean>;
  insertUsage: (rows: UsageRow[]) => Promise<void>;
  usageTotals: () => Promise<UsageTotal[]>;
  purge: (cutoffIso: string) => Promise<void>;
  rate: (id: string, limit: number, windowMs: number) => Promise<boolean>;
};

type UsageRow = {
  id: string;
  auditId: string;
  createdAt: string;
  agent: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  latencyMs: number;
  ok: number;
  note: string;
};

export type UsageTotal = {
  model: string;
  agent: string;
  calls: number;
  totalTokens: number;
};

const globalStore = globalThis as unknown as {
  parwaazDriver?: Promise<Driver>;
  parwaazSchemaReady?: boolean;
  parwaazPurgedAt?: number;
};

function cutoffIso(): string {
  return new Date(Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000).toISOString();
}

async function postgresDriver(url: string): Promise<Driver> {
  const postgres = (await import("postgres")).default;
  const { drizzle } = await import("drizzle-orm/postgres-js");
  const client = postgres(url, {
    max: 1,
    prepare: false,
    ssl: /localhost|127\.0\.0\.1/.test(url) ? undefined : "require",
  });
  if (!globalStore.parwaazSchemaReady) {
    const existing = await client`SELECT to_regclass('public.usage_events') AS name`;
    if (!existing[0]?.name) {
      const reserved = await client.reserve();
      try {
        await reserved`SELECT pg_advisory_lock(842150451)`;
        const again = await reserved`SELECT to_regclass('public.usage_events') AS name`;
        if (!again[0]?.name) {
          await reserved.unsafe(CREATE_AUDITS);
          await reserved.unsafe(CREATE_USAGE);
          await reserved.unsafe(CREATE_RATES);
          await reserved`ALTER TABLE audits ADD COLUMN IF NOT EXISTS owner_hash text NOT NULL DEFAULT ''`;
          await reserved`ALTER TABLE audits ADD COLUMN IF NOT EXISTS visibility text NOT NULL DEFAULT 'private'`;
        }
        await reserved`SELECT pg_advisory_unlock(842150451)`;
      } finally {
        reserved.release();
      }
    }
    globalStore.parwaazSchemaReady = true;
  }
  const db = drizzle(client, { schema: { audits, usageEvents } });
  return {
    kind: "postgres",
    async insertAudit(row) {
      await db.insert(audits).values(row).onConflictDoUpdate({ target: audits.id, set: row });
    },
    async getAudit(id) {
      const rows = await db.select().from(audits).where(eq(audits.id, id)).limit(1);
      return rows[0] ?? null;
    },
    async listAudits(ownerHash, limit) {
      return db.select().from(audits).where(eq(audits.ownerHash, ownerHash)).orderBy(desc(audits.createdAt)).limit(limit);
    },
    async deleteAudit(id, ownerHash) {
      const rows = await db.delete(audits).where(sql`${audits.id} = ${id} AND ${audits.ownerHash} = ${ownerHash}`).returning({ id: audits.id });
      if (rows.length) await db.delete(usageEvents).where(eq(usageEvents.auditId, id));
      return rows.length > 0;
    },
    async insertUsage(rows) {
      if (!rows.length) return;
      await db.insert(usageEvents).values(rows);
    },
    async usageTotals() {
      const rows = await db
        .select({
          model: usageEvents.model,
          agent: usageEvents.agent,
          calls: sql<number>`count(*)::int`,
          totalTokens: sql<number>`coalesce(sum(${usageEvents.totalTokens}), 0)::int`,
        })
        .from(usageEvents)
        .groupBy(usageEvents.model, usageEvents.agent);
      return rows;
    },
    async purge(cutoff) {
      await db.delete(audits).where(sql`${audits.createdAt} < ${cutoff}`);
      await db.delete(usageEvents).where(sql`${usageEvents.createdAt} < ${cutoff}`);
      await client`DELETE FROM rate_buckets WHERE reset_at < ${new Date().toISOString()}`;
    },
    async rate(id, limit, windowMs) {
      const now = new Date();
      const reset = new Date(now.getTime() + windowMs).toISOString();
      const rows = await client<{ hits: number }[]>`
        INSERT INTO rate_buckets (id, hits, reset_at)
        VALUES (${id}, 1, ${reset})
        ON CONFLICT (id) DO UPDATE SET
          hits = CASE WHEN rate_buckets.reset_at < ${now.toISOString()} THEN 1 ELSE rate_buckets.hits + 1 END,
          reset_at = CASE WHEN rate_buckets.reset_at < ${now.toISOString()} THEN ${reset} ELSE rate_buckets.reset_at END
        RETURNING hits
      `;
      return Number(rows[0]?.hits ?? 1) <= limit;
    },
  };
}

async function sqliteDriver(): Promise<Driver> {
  const { createClient } = await import("@libsql/client");
  const { drizzle } = await import("drizzle-orm/libsql");
  const file = path.join(dataDir(), "parwaaz.db");
  const client = createClient({ url: `file:${file}` });
  await client.execute(CREATE_AUDITS);
  await client.execute(CREATE_USAGE);
  await client.execute(CREATE_RATES);
  await client.execute("ALTER TABLE audits ADD COLUMN owner_hash TEXT NOT NULL DEFAULT ''").catch(() => undefined);
  await client.execute("ALTER TABLE audits ADD COLUMN visibility TEXT NOT NULL DEFAULT 'private'").catch(() => undefined);
  const db = drizzle(client, { schema: { auditsSqlite, usageEventsSqlite } });
  return {
    kind: "sqlite",
    async insertAudit(row) {
      await db.insert(auditsSqlite).values(row).onConflictDoUpdate({ target: auditsSqlite.id, set: row });
    },
    async getAudit(id) {
      const rows = await db.select().from(auditsSqlite).where(eq(auditsSqlite.id, id)).limit(1);
      return rows[0] ?? null;
    },
    async listAudits(ownerHash, limit) {
      return db
        .select()
        .from(auditsSqlite)
        .where(eq(auditsSqlite.ownerHash, ownerHash))
        .orderBy(desc(auditsSqlite.createdAt))
        .limit(limit);
    },
    async deleteAudit(id, ownerHash) {
      const rows = await db
        .delete(auditsSqlite)
        .where(sql`${auditsSqlite.id} = ${id} AND ${auditsSqlite.ownerHash} = ${ownerHash}`)
        .returning({ id: auditsSqlite.id });
      if (rows.length) await db.delete(usageEventsSqlite).where(eq(usageEventsSqlite.auditId, id));
      return rows.length > 0;
    },
    async insertUsage(rows) {
      if (!rows.length) return;
      await db.insert(usageEventsSqlite).values(rows);
    },
    async usageTotals() {
      const rows = await db
        .select({
          model: usageEventsSqlite.model,
          agent: usageEventsSqlite.agent,
          calls: sql<number>`count(*)`,
          totalTokens: sql<number>`coalesce(sum(${usageEventsSqlite.totalTokens}), 0)`,
        })
        .from(usageEventsSqlite)
        .groupBy(usageEventsSqlite.model, usageEventsSqlite.agent);
      return rows.map((row) => ({ ...row, calls: Number(row.calls), totalTokens: Number(row.totalTokens) }));
    },
    async purge(cutoff) {
      await db.delete(auditsSqlite).where(sql`${auditsSqlite.createdAt} < ${cutoff}`);
      await db.delete(usageEventsSqlite).where(sql`${usageEventsSqlite.createdAt} < ${cutoff}`);
      await client.execute({ sql: "DELETE FROM rate_buckets WHERE reset_at < ?", args: [new Date().toISOString()] });
    },
    async rate(id, limit, windowMs) {
      const now = new Date();
      const reset = new Date(now.getTime() + windowMs).toISOString();
      const existing = await client.execute({ sql: "SELECT hits, reset_at FROM rate_buckets WHERE id = ?", args: [id] });
      const row = existing.rows[0] as { hits?: number; reset_at?: string } | undefined;
      if (!row || String(row.reset_at) < now.toISOString()) {
        await client.execute({
          sql: "INSERT INTO rate_buckets (id, hits, reset_at) VALUES (?, 1, ?) ON CONFLICT(id) DO UPDATE SET hits = 1, reset_at = excluded.reset_at",
          args: [id, reset],
        });
        return true;
      }
      const hits = Number(row.hits ?? 0) + 1;
      await client.execute({ sql: "UPDATE rate_buckets SET hits = ? WHERE id = ?", args: [hits, id] });
      return hits <= limit;
    },
  };
}

export function resetDatabaseForTests(): void {
  globalStore.parwaazDriver = undefined;
}

async function driver(): Promise<Driver> {
  if (!globalStore.parwaazDriver) {
    globalStore.parwaazDriver = process.env.DATABASE_URL ? postgresDriver(process.env.DATABASE_URL) : sqliteDriver();
  }
  const current = await globalStore.parwaazDriver;
  if (Date.now() - (globalStore.parwaazPurgedAt ?? 0) > 60_000) {
    globalStore.parwaazPurgedAt = Date.now();
    await current.purge(cutoffIso());
  }
  return current;
}

export function databaseKind(): "postgres" | "sqlite" {
  return process.env.DATABASE_URL ? "postgres" : "sqlite";
}

function toSummary(row: AuditRow): AuditSummary {
  return {
    id: row.id,
    createdAt: row.createdAt,
    applicantName: row.applicantName,
    score: row.score,
    destination: row.destination,
    mode: row.mode === "live" ? "live" : "demo",
    engine: row.engine === "gemini" ? "gemini" : "demo-runtime",
  };
}

export async function saveAudit(
  audit: AuditPayload,
  access: { ownerHash: string; visibility: "public" | "private" },
): Promise<AuditPayload> {
  const masked = maskPii({ ...audit, visibility: access.visibility });
  const current = await driver();
  await current.insertAudit({
    id: masked.id,
    createdAt: masked.createdAt,
    mode: masked.mode,
    destination: masked.file.destination,
    applicantName: masked.file.applicantName,
    score: masked.score,
    engine: masked.engine,
    payload: JSON.stringify(masked),
    ownerHash: access.ownerHash,
    visibility: access.visibility,
  });
  return masked;
}

export async function recordUsage(auditId: string, calls: ModelCall[]): Promise<void> {
  if (!calls.length) return;
  const current = await driver();
  const createdAt = new Date().toISOString();
  await current.insertUsage(
    calls.map((call, index) => ({
      id: `${auditId}:${call.agent}:${index}`,
      auditId,
      createdAt,
      agent: call.agent,
      model: call.model,
      inputTokens: call.inputTokens,
      outputTokens: call.outputTokens,
      totalTokens: call.totalTokens,
      latencyMs: call.latencyMs,
      ok: call.ok ? 1 : 0,
      note: call.note.slice(0, 180),
    })),
  );
}

export async function getAudit(
  id: string,
  ownerHash: string | null,
): Promise<{ audit: AuditPayload; canDelete: boolean } | null> {
  const row = await (await driver()).getAudit(id);
  if (!row) return null;
  const owned = Boolean(ownerHash) && row.ownerHash === ownerHash;
  if (row.visibility !== "public" && !owned) return null;
  return { audit: JSON.parse(row.payload) as AuditPayload, canDelete: owned };
}

export async function listAudits(ownerHash: string, limit = 12): Promise<AuditSummary[]> {
  if (!ownerHash) return [];
  const rows = await (await driver()).listAudits(ownerHash, limit);
  return rows.map(toSummary);
}

export async function deleteAudit(id: string, ownerHash: string): Promise<boolean> {
  if (!ownerHash) return false;
  return (await driver()).deleteAudit(id, ownerHash);
}

export async function usageTotals(): Promise<UsageTotal[]> {
  return (await driver()).usageTotals();
}

export async function allowRate(action: "audit" | "tts", ip: string): Promise<boolean> {
  const limit = action === "audit" ? 8 : 30;
  const hashed = createHash("sha256").update(`${action}:${ip}`).digest("hex").slice(0, 32);
  return (await driver()).rate(`${action}:${hashed}`, limit, 10 * 60 * 1000);
}

export async function pingDatabase(): Promise<"postgres" | "sqlite"> {
  return (await driver()).kind;
}
