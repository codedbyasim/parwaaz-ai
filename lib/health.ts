import type { HealthStatus } from "@/lib/domain";
import { pingDatabase } from "@/lib/db/repository";
import { geminiMode, geminiModel } from "@/lib/gemini";
import { logError } from "@/lib/security";
import { ttsMode } from "@/lib/tts";

export async function getHealth(): Promise<HealthStatus> {
  let database: HealthStatus["database"] = "unavailable";
  try {
    database = await pingDatabase();
  } catch (error) {
    logError("health db", error);
  }
  return {
    gemini: geminiMode() ?? "missing",
    model: geminiModel(),
    tts: ttsMode() ?? "missing",
    database,
    blob: "not-stored",
  };
}
