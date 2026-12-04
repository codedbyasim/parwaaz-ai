import { GoogleGenAI } from "@google/genai";

export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash";

export type GeminiMode = "api-key" | "vertex-express" | "vertex";

/** Vertex express mode is selected only by the literal true, matching @google/genai. */
export function vertexExpressEnabled(): boolean {
  return (process.env.GOOGLE_GENAI_USE_VERTEXAI ?? "").trim().toLowerCase() === "true";
}

export function geminiModel(): string {
  const configured = process.env.GEMINI_MODEL?.trim();
  return configured || DEFAULT_GEMINI_MODEL;
}

export function geminiMode(): GeminiMode | null {
  if (process.env.GEMINI_API_KEY) {
    return vertexExpressEnabled() ? "vertex-express" : "api-key";
  }
  if (process.env.GOOGLE_CLOUD_PROJECT) return "vertex";
  return null;
}

export function getClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey && vertexExpressEnabled()) {
    // Express-mode keys are rejected by generativelanguage.googleapis.com.
    // v1 on aiplatform.googleapis.com is the endpoint that accepts them.
    return new GoogleGenAI({
      vertexai: true,
      apiKey,
      apiVersion: "v1",
    });
  }
  if (apiKey) {
    return new GoogleGenAI({ apiKey });
  }
  if (process.env.GOOGLE_CLOUD_PROJECT) {
    return new GoogleGenAI({
      vertexai: true,
      project: process.env.GOOGLE_CLOUD_PROJECT,
      location: process.env.GOOGLE_CLOUD_LOCATION || "us-central1",
    });
  }
  return null;
}

function safeError(error: unknown): string {
  const message = error instanceof Error ? error.message : "Gemini request failed";
  if (/failed query|insert into|update |delete from|usage_events|params:/i.test(message)) {
    return "The save did not finish.";
  }
  return message
    .replace(/AIza[\w-]{8,}/g, "[key]")
    .replace(/ya29\.[\w\-._]+/g, "[key]")
    .replace(/postgres(?:ql)?:\/\/\S+/gi, "[database]")
    .replace(/\b\d{5}[-\s]?\d{7}[-\s]?\d\b/g, "[id]")
    .slice(0, 180);
}

export { safeError };
