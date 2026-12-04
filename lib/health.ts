import type { HealthStatus } from "@/lib/domain";
import { pingDatabase } from "@/lib/db/repository";
import { geminiMode, geminiModel } from "@/lib/gemini";
import { ttsMode } from "@/lib/tts";

export async function getHealth(): Promise<HealthStatus> {
  let database: HealthStatus["database"] = "unavailable";
  try {
    database = await pingDatabase();
  } catch (error) {
    console.error("Database ping failed", error);
  }
  return {
    gemini: geminiMode() ?? "missing",
    model: geminiModel(),
    tts: ttsMode() ?? "missing",
    database,
    blob: process.env.BLOB_READ_WRITE_TOKEN
      ? "vercel"
      : process.env.DATABASE_URL
        ? "memory"
        : "local",
  };
}
