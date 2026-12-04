import type { HealthStatus } from "@/lib/domain";
import { databaseKind, pingDatabase } from "@/lib/db/repository";
import { geminiMode, geminiModel } from "@/lib/gemini";
import { logError } from "@/lib/security";
import { ttsMode } from "@/lib/tts";

const HEALTH_CACHE_MS = 60_000;
let cachedDb: { status: HealthStatus["database"]; at: number } | null = null;

export async function getHealth(options?: { fast?: boolean }): Promise<HealthStatus> {
  let database: HealthStatus["database"] = "unavailable";
  const fresh = cachedDb && Date.now() - cachedDb.at < HEALTH_CACHE_MS;
  if (options?.fast) {
    database = fresh ? cachedDb!.status : databaseKind();
  } else {
    try {
      database = await pingDatabase();
      cachedDb = { status: database, at: Date.now() };
    } catch (error) {
      cachedDb = null;
      logError("health db", error);
    }
  }
  return {
    gemini: geminiMode() ?? "missing",
    model: geminiModel(),
    tts: ttsMode() ?? "missing",
    database,
    blob: "not-stored",
  };
}
