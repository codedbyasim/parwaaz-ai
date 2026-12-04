import path from "node:path";
import { desc, eq } from "drizzle-orm";
import type { AuditPayload, AuditSummary } from "@/lib/domain";
import { dataDir } from "@/lib/data-dir";
import { audits } from "@/lib/db/schema";
import { auditsSqlite } from "@/lib/db/sqlite-schema";

const CREATE_SQL = `
CREATE TABLE IF NOT EXISTS audits (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  mode TEXT NOT NULL,
  destination TEXT NOT NULL,
  applicant_name TEXT NOT NULL,
  score INTEGER NOT NULL,
  engine TEXT NOT NULL,
  payload TEXT NOT NULL
)`;

type Row = {
  id: string;
  createdAt: string;
  mode: string;
  destination: string;
  applicantName: string;
  score: number;
  engine: string;
  payload: string;
};

type Driver =
  | { kind: "postgres"; insert: (row: Row) => Promise<void>; get: (id: string) => Promise<Row | null>; list: (limit: number) => Promise<Row[]> }
  | { kind: "sqlite"; insert: (row: Row) => Promise<void>; get: (id: string) => Promise<Row | null>; list: (limit: number) => Promise<Row[]> };

const globalStore = globalThis as unknown as { parwaazDriver?: Promise<Driver> };

function rowValues(row: Row) {
  return {
    id: row.id,
    createdAt: row.createdAt,
    mode: row.mode,
    destination: row.destination,
    applicantName: row.applicantName,
    score: row.score,
    engine: row.engine,
    payload: row.payload,
  };
}

async function postgresDriver(url: string): Promise<Driver> {
  const postgres = (await import("postgres")).default;
  const { drizzle } = await import("drizzle-orm/postgres-js");
  const sql = postgres(url, {
    max: 1,
    prepare: false,
    ssl: /localhost|127\.0\.0\.1/.test(url) ? undefined : "require",
  });
  try {
    const { migrate } = await import("drizzle-orm/postgres-js/migrator");
    const folder = path.join(process.cwd(), "drizzle");
    await migrate(drizzle(sql), { migrationsFolder: folder });
  } catch (error) {
    console.error("Drizzle migrate failed, applying the base table", error);
    await sql.unsafe(CREATE_SQL);
  }
  const db = drizzle(sql, { schema: { audits } });
  return {
    kind: "postgres",
    async insert(row) {
      await db.insert(audits).values(rowValues(row)).onConflictDoUpdate({
        target: audits.id,
        set: rowValues(row),
      });
    },
    async get(id) {
      const rows = await db.select().from(audits).where(eq(audits.id, id)).limit(1);
      return rows[0] ?? null;
    },
    async list(limit: number) {
      return db.select().from(audits).orderBy(desc(audits.createdAt)).limit(limit);
    },
  };
}

async function sqliteDriver(): Promise<Driver> {
  const { createClient } = await import("@libsql/client");
  const { drizzle } = await import("drizzle-orm/libsql");
  const file = path.join(dataDir(), "parwaaz.db");
  const client = createClient({ url: `file:${file}` });
  await client.execute(CREATE_SQL);
  const db = drizzle(client, { schema: { auditsSqlite } });
  return {
    kind: "sqlite",
    async insert(row) {
      await db.insert(auditsSqlite).values(rowValues(row)).onConflictDoUpdate({
        target: auditsSqlite.id,
        set: rowValues(row),
      });
    },
    async get(id) {
      const rows = await db.select().from(auditsSqlite).where(eq(auditsSqlite.id, id)).limit(1);
      return rows[0] ?? null;
    },
    async list(limit: number) {
      return db.select().from(auditsSqlite).orderBy(desc(auditsSqlite.createdAt)).limit(limit);
    },
  };
}

export function databaseKind(): "postgres" | "sqlite" {
  return process.env.DATABASE_URL ? "postgres" : "sqlite";
}

async function driver(): Promise<Driver> {
  if (!globalStore.parwaazDriver) {
    globalStore.parwaazDriver = process.env.DATABASE_URL
      ? postgresDriver(process.env.DATABASE_URL)
      : sqliteDriver();
  }
  return globalStore.parwaazDriver;
}

function toRow(audit: AuditPayload): Row {
  return {
    id: audit.id,
    createdAt: audit.createdAt,
    mode: audit.mode,
    destination: audit.file.destination,
    applicantName: audit.file.applicantName,
    score: audit.score,
    engine: audit.engine,
    payload: JSON.stringify(audit),
  };
}

function toSummary(row: Row): AuditSummary {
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

export async function saveAudit(audit: AuditPayload): Promise<void> {
  await (await driver()).insert(toRow(audit));
}

export async function getAudit(id: string): Promise<AuditPayload | null> {
  const row = await (await driver()).get(id);
  if (!row) return null;
  return JSON.parse(row.payload) as AuditPayload;
}

export async function listAudits(limit = 12): Promise<AuditSummary[]> {
  const rows = await (await driver()).list(limit);
  return rows.map(toSummary);
}

export async function pingDatabase(): Promise<"postgres" | "sqlite"> {
  const current = await driver();
  return current.kind;
}
