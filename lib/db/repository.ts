import { createHash, randomBytes } from "node:crypto";
import path from "node:path";
import { and, desc, eq, ne, sql } from "drizzle-orm";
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
  visibility TEXT NOT NULL DEFAULT 'private',
  status TEXT NOT NULL DEFAULT 'ready'
)`;

const CREATE_USAGE = `
CREATE TABLE IF NOT EXISTS usage_events (
  id TEXT PRIMARY KEY,
  audit_id TEXT NOT NULL REFERENCES audits(id),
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
  status: string;
};

type Driver = {
  kind: "postgres" | "sqlite";
  insertAudit: (row: AuditRow) => Promise<void>;
  insertDraft: (row: AuditRow) => Promise<void>;
  getAudit: (id: string) => Promise<AuditRow | null>;
  listAudits: (ownerHash: string, limit: number) => Promise<AuditRow[]>;
  deleteAudit: (id: string, ownerHash: string) => Promise<boolean>;
  clearOwnerAudits: (ownerHash: string) => Promise<number>;
  insertUsage: (rows: UsageRow[]) => Promise<void>;
  usageFor: (auditId: string) => Promise<{ id: string; agent: string; totalTokens: number }[]>;
  usageTotals: () => Promise<UsageTotal[]>;
  purge: (cutoffIso: string) => Promise<void>;
  rate: (id: string, limit: number, windowMs: number) => Promise<boolean>;
  close: () => void | Promise<void>;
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
  parwaazClose?: () => void | Promise<void>;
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
    max: 3,
    prepare: false,
    ssl: /localhost|127\.0\.0\.1/.test(url) ? undefined : "require",
  });
  if (!globalStore.parwaazSchemaReady) {
    try {
      const check = await client<{ ok: boolean }[]>`
        SELECT (
          to_regclass('public.audits') IS NOT NULL
          AND to_regclass('public.usage_events') IS NOT NULL
          AND to_regclass('public.rate_buckets') IS NOT NULL
          AND EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema = 'public' AND table_name = 'audits' AND column_name = 'status'
          )
        ) AS ok
      `;
      if (!check[0]?.ok) {
        await client.begin(async (tx) => {
          await tx`SELECT pg_advisory_xact_lock(842150451)`;
          await tx.unsafe(CREATE_AUDITS);
          await tx.unsafe(CREATE_USAGE);
          await tx.unsafe(CREATE_RATES);
          await tx`ALTER TABLE audits ADD COLUMN IF NOT EXISTS owner_hash text NOT NULL DEFAULT ''`;
          await tx`ALTER TABLE audits ADD COLUMN IF NOT EXISTS visibility text NOT NULL DEFAULT 'private'`;
          await tx`ALTER TABLE audits ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'ready'`;
          await tx`ALTER TABLE usage_events ALTER COLUMN id TYPE text`;
          await tx`ALTER TABLE usage_events ALTER COLUMN audit_id TYPE text`;
        });
      }
      globalStore.parwaazSchemaReady = true;
    } catch (error) {
      await client.end({ timeout: 1 }).catch(() => undefined);
      throw error;
    }
  }
  const db = drizzle(client, { schema: { audits, usageEvents } });
  return {
    kind: "postgres",
    async insertAudit(row) {
      await db.insert(audits).values(row).onConflictDoUpdate({ target: audits.id, set: row });
    },
    async insertDraft(row) {
      await db.insert(audits).values(row).onConflictDoNothing();
    },
    async getAudit(id) {
      const rows = await db.select().from(audits).where(eq(audits.id, id)).limit(1);
      const row = rows[0] ?? null;
      if (!row || row.status === "draft") return null;
      return row;
    },
    async listAudits(ownerHash, limit) {
      return db
        .select()
        .from(audits)
        .where(and(eq(audits.ownerHash, ownerHash), ne(audits.status, "draft")))
        .orderBy(desc(audits.createdAt))
        .limit(limit);
    },
    async deleteAudit(id, ownerHash) {
      const rows = await db
        .select({ id: audits.id })
        .from(audits)
        .where(sql`${audits.id} = ${id} AND ${audits.ownerHash} = ${ownerHash}`)
        .limit(1);
      if (!rows.length) return false;
      await db.delete(usageEvents).where(eq(usageEvents.auditId, id));
      await db.delete(audits).where(sql`${audits.id} = ${id} AND ${audits.ownerHash} = ${ownerHash}`);
      return true;
    },
    async clearOwnerAudits(ownerHash) {
      const owned = await db
        .select({ id: audits.id })
        .from(audits)
        .where(eq(audits.ownerHash, ownerHash));
      if (!owned.length) return 0;
      await client`DELETE FROM usage_events WHERE audit_id IN (SELECT id FROM audits WHERE owner_hash = ${ownerHash})`;
      await db.delete(audits).where(eq(audits.ownerHash, ownerHash));
      return owned.length;
    },
    async insertUsage(rows) {
      if (!rows.length) return;
      await db.insert(usageEvents).values(rows);
    },
    async usageFor(auditId) {
      return db
        .select({ id: usageEvents.id, agent: usageEvents.agent, totalTokens: usageEvents.totalTokens })
        .from(usageEvents)
        .where(eq(usageEvents.auditId, auditId));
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
      await client`DELETE FROM usage_events WHERE created_at < ${cutoff} OR audit_id IN (SELECT id FROM audits WHERE created_at < ${cutoff})`;
      await db.delete(audits).where(sql`${audits.createdAt} < ${cutoff}`);
      await client`DELETE FROM rate_buckets WHERE reset_at < ${new Date().toISOString()}`;
    },
    close() {
      return client.end({ timeout: 1 }).catch(() => undefined);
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
  await client.execute("PRAGMA foreign_keys = ON");
  await client.execute(CREATE_AUDITS);
  await client.execute(CREATE_USAGE);
  await client.execute(CREATE_RATES);
  await client.execute("ALTER TABLE audits ADD COLUMN owner_hash TEXT NOT NULL DEFAULT ''").catch(() => undefined);
  await client.execute("ALTER TABLE audits ADD COLUMN visibility TEXT NOT NULL DEFAULT 'private'").catch(() => undefined);
  await client.execute("ALTER TABLE audits ADD COLUMN status TEXT NOT NULL DEFAULT 'ready'").catch(() => undefined);
  const db = drizzle(client, { schema: { auditsSqlite, usageEventsSqlite } });
  return {
    kind: "sqlite",
    async insertAudit(row) {
      await db.insert(auditsSqlite).values(row).onConflictDoUpdate({ target: auditsSqlite.id, set: row });
    },
    async insertDraft(row) {
      await db.insert(auditsSqlite).values(row).onConflictDoNothing();
    },
    async getAudit(id) {
      const rows = await db.select().from(auditsSqlite).where(eq(auditsSqlite.id, id)).limit(1);
      const row = rows[0] ?? null;
      if (!row || row.status === "draft") return null;
      return row;
    },
    async listAudits(ownerHash, limit) {
      return db
        .select()
        .from(auditsSqlite)
        .where(and(eq(auditsSqlite.ownerHash, ownerHash), ne(auditsSqlite.status, "draft")))
        .orderBy(desc(auditsSqlite.createdAt))
        .limit(limit);
    },
    async deleteAudit(id, ownerHash) {
      const rows = await db
        .select({ id: auditsSqlite.id })
        .from(auditsSqlite)
        .where(sql`${auditsSqlite.id} = ${id} AND ${auditsSqlite.ownerHash} = ${ownerHash}`)
        .limit(1);
      if (!rows.length) return false;
      await db.delete(usageEventsSqlite).where(eq(usageEventsSqlite.auditId, id));
      await db.delete(auditsSqlite).where(sql`${auditsSqlite.id} = ${id} AND ${auditsSqlite.ownerHash} = ${ownerHash}`);
      return true;
    },
    async clearOwnerAudits(ownerHash) {
      const owned = await db
        .select({ id: auditsSqlite.id })
        .from(auditsSqlite)
        .where(eq(auditsSqlite.ownerHash, ownerHash));
      if (!owned.length) return 0;
      await client.execute({
        sql: "DELETE FROM usage_events WHERE audit_id IN (SELECT id FROM audits WHERE owner_hash = ?)",
        args: [ownerHash],
      });
      await db.delete(auditsSqlite).where(eq(auditsSqlite.ownerHash, ownerHash));
      return owned.length;
    },
    async insertUsage(rows) {
      if (!rows.length) return;
      await db.insert(usageEventsSqlite).values(rows);
    },
    async usageFor(auditId) {
      const rows = await db
        .select({ id: usageEventsSqlite.id, agent: usageEventsSqlite.agent, totalTokens: usageEventsSqlite.totalTokens })
        .from(usageEventsSqlite)
        .where(eq(usageEventsSqlite.auditId, auditId));
      return rows.map((row) => ({ ...row, totalTokens: Number(row.totalTokens) }));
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
      await client.execute({
        sql: "DELETE FROM usage_events WHERE created_at < ? OR audit_id IN (SELECT id FROM audits WHERE created_at < ?)",
        args: [cutoff, cutoff],
      });
      await db.delete(auditsSqlite).where(sql`${auditsSqlite.createdAt} < ${cutoff}`);
      await client.execute({ sql: "DELETE FROM rate_buckets WHERE reset_at < ?", args: [new Date().toISOString()] });
    },
    close() {
      client.close();
    },
    async rate(id, limit, windowMs) {
      const now = new Date();
      const nowIso = now.toISOString();
      const reset = new Date(now.getTime() + windowMs).toISOString();
      const result = await client.execute({
        sql: "INSERT INTO rate_buckets (id, hits, reset_at) VALUES (?, 1, ?) ON CONFLICT(id) DO UPDATE SET hits = CASE WHEN rate_buckets.reset_at < ? THEN 1 ELSE rate_buckets.hits + 1 END, reset_at = CASE WHEN rate_buckets.reset_at < ? THEN excluded.reset_at ELSE rate_buckets.reset_at END RETURNING hits",
        args: [id, reset, nowIso, nowIso],
      });
      const row = result.rows[0] as { hits?: number } | undefined;
      return Number(row?.hits ?? 1) <= limit;
    },
  };
}

export function resetDatabaseForTests(): void {
  void globalStore.parwaazClose?.();
  globalStore.parwaazClose = undefined;
  globalStore.parwaazDriver = undefined;
  globalStore.parwaazSchemaReady = undefined;
  globalStore.parwaazPurgedAt = undefined;
}

async function driver(): Promise<Driver> {
  if (!globalStore.parwaazDriver) {
    const created = process.env.DATABASE_URL ? postgresDriver(process.env.DATABASE_URL) : sqliteDriver();
    globalStore.parwaazDriver = created.then(
      (resolved) => {
        globalStore.parwaazClose = () => resolved.close();
        return resolved;
      },
      (error) => {
        globalStore.parwaazDriver = undefined;
        globalStore.parwaazClose = undefined;
        throw error;
      },
    );
  }
  const current = await globalStore.parwaazDriver;
  const purgeInterval = current.kind === "postgres" ? 300_000 : 60_000;
  if (Date.now() - (globalStore.parwaazPurgedAt ?? 0) > purgeInterval) {
    globalStore.parwaazPurgedAt = Date.now();
    if (current.kind === "postgres") {
      void current.purge(cutoffIso()).catch(() => undefined);
    } else {
      await current.purge(cutoffIso());
    }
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
    status: "ready",
  });
  return masked;
}

export async function recordUsage(auditId: string, calls: ModelCall[], ownerHash = ""): Promise<void> {
  if (!calls.length) return;
  const current = await driver();
  const createdAt = new Date().toISOString();
  await current.insertDraft({
    id: auditId,
    createdAt,
    mode: "live",
    destination: "pending",
    applicantName: "Reading",
    score: 0,
    engine: "gemini",
    payload: "{}",
    ownerHash,
    visibility: "private",
    status: "draft",
  });
  await current.insertUsage(
    calls.map((call, index) => ({
      id: `${auditId}:${call.agent}:${index}:${randomBytes(8).toString("hex")}`,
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

export async function usageForAudit(auditId: string): Promise<{ id: string; agent: string; totalTokens: number }[]> {
  return (await driver()).usageFor(auditId);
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

export async function clearOwnerAudits(ownerHash: string): Promise<number> {
  if (!ownerHash) return 0;
  return (await driver()).clearOwnerAudits(ownerHash);
}

export async function usageTotals(): Promise<UsageTotal[]> {
  return (await driver()).usageTotals();
}

export async function allowRate(action: "audit" | "demo" | "tts", ip: string): Promise<boolean> {
  const limit = action === "demo" ? 40 : action === "tts" ? 60 : 20;
  const hashed = createHash("sha256").update(`${action}:${ip}`).digest("hex").slice(0, 32);
  return (await driver()).rate(`${action}:${hashed}`, limit, 10 * 60 * 1000);
}

export async function pingDatabase(): Promise<"postgres" | "sqlite"> {
  return (await driver()).kind;
}
