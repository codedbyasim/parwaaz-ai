import type { HealthStatus } from "@/lib/domain";
import { pingDatabase } from "@/lib/db/repository";
import { geminiMode } from "@/lib/gemini";
import { ttsConfigured } from "@/lib/tts";

export async function getHealth(): Promise<HealthStatus> {
  let database: HealthStatus["database"] = "unavailable";
  try {
    database = await pingDatabase();
  } catch (error) {
    console.error("Database ping failed", error);
  }
  return {
    gemini: geminiMode() ?? "missing",
    model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
    tts: ttsConfigured() ? "credentials" : "missing",
    database,
    blob: process.env.BLOB_READ_WRITE_TOKEN ? "vercel" : "local",
  };
}
