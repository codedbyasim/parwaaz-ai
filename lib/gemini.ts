import { GoogleGenAI, type Content, type GenerateContentResponse, type Part } from "@google/genai";

export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash";

export type GeminiMode = "api-key" | "vertex-express" | "vertex";

/** Vertex express mode is selected only by the literal true, matching @google/genai. */
export function vertexExpressEnabled(): boolean {
  return (process.env.GOOGLE_GENAI_USE_VERTEXAI ?? "").trim().toLowerCase() === "true";
}

export function geminiBaseUrl(): string | null {
  const raw = process.env.GEMINI_BASE_URL?.trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    const local = parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
    if (parsed.protocol !== "https:" && !local) return null;
    return raw.replace(/\/+$/, "");
  } catch {
    return null;
  }
}

export function geminiModel(): string {
  const configured = process.env.GEMINI_MODEL?.trim();
  return configured || DEFAULT_GEMINI_MODEL;
}

export function geminiMode(): GeminiMode | null {
  if (process.env.GEMINI_API_KEY) {
    if (geminiBaseUrl()) return "api-key";
    return vertexExpressEnabled() ? "vertex-express" : "api-key";
  }
  if (process.env.GOOGLE_CLOUD_PROJECT) return "vertex";
  return null;
}

export function getClient(): GoogleGenAI | null {
  if (geminiBaseUrl()) return null;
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

function normalizeSchema(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(normalizeSchema);
  if (!node || typeof node !== "object") return node;
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(node)) {
    if (key === "type" && typeof value === "string") {
      out[key] = value.toLowerCase();
    } else if (key === "nullable") {
      continue;
    } else {
      out[key] = normalizeSchema(value);
    }
  }
  return out;
}

type CompatMessage =
  | { role: "system"; content: string }
  | { role: "user"; content: string | Array<Record<string, unknown>> }
  | { role: "assistant"; content: string | null };

function convertPart(part: Part): Record<string, unknown> | null {
  if (typeof part.text === "string" && part.text.length > 0) {
    return { type: "text", text: part.text };
  }
  if (part.inlineData?.data && part.inlineData?.mimeType) {
    return {
      type: "image_url",
      image_url: {
        url: `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`,
      },
    };
  }
  return null;
}

function buildMessages(system: string, contents: Content[], responseSchema?: object): CompatMessage[] {
  const sysText = responseSchema
    ? `${system}\n\nReturn ONLY a single valid JSON object matching this schema (no markdown fences, no commentary):\n${JSON.stringify(normalizeSchema(responseSchema))}`
    : system;
  const messages: CompatMessage[] = [{ role: "system", content: sysText }];
  for (const turn of contents) {
    const parts = (turn.parts ?? []).map(convertPart).filter((item): item is Record<string, unknown> => item !== null);
    if (!parts.length) continue;
    const role = turn.role === "model" ? "assistant" : "user";
    if (role === "assistant") {
      const joined = parts
        .map((p) => (typeof p.text === "string" ? p.text : ""))
        .filter(Boolean)
        .join("\n");
      messages.push({ role: "assistant", content: joined || null });
    } else if (parts.every((p) => p.type === "text")) {
      messages.push({
        role: "user",
        content: parts.map((p) => String(p.text ?? "")).join("\n\n"),
      });
    } else {
      messages.push({ role: "user", content: parts });
    }
  }
  return messages;
}

export async function callGatewayChat(args: {
  baseUrl: string;
  apiKey: string;
  model: string;
  system: string;
  contents: Content[];
  allowed: string[];
  declarations: object[];
  responseSchema?: object;
  maxTokens: number;
  timeoutMs: number;
}): Promise<GenerateContentResponse> {
  const endpoint = args.baseUrl.endsWith("/chat/completions")
    ? args.baseUrl
    : `${args.baseUrl}/chat/completions`;
  const messages = buildMessages(args.system, args.contents, args.responseSchema);

  const tools = args.declarations.length
    ? args.declarations.map((decl) => {
        const record = decl as { name?: string; description?: string; parameters?: object };
        return {
          type: "function",
          function: {
            name: record.name ?? "",
            description: record.description ?? "",
            parameters: normalizeSchema(record.parameters ?? { type: "object", properties: {} }),
          },
        };
      })
    : undefined;

  const baseBody: Record<string, unknown> = {
    model: args.model,
    messages,
    temperature: 0.2,
    max_tokens: args.maxTokens,
  };
  if (/gemini-3/i.test(args.model)) {
    baseBody.reasoning_effort = "low";
  }
  if (args.responseSchema) {
    baseBody.response_format = { type: "json_object" };
  } else if (tools && tools.length) {
    baseBody.tools = tools;
    baseBody.tool_choice =
      args.allowed.length === 1
        ? { type: "function", function: { name: args.allowed[0] } }
        : "required";
  }

  const send = async (body: Record<string, unknown>) =>
    fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${args.apiKey}`,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(Math.max(1_000, args.timeoutMs)),
    });

  let response = await send(baseBody);
  if (response.status === 400 && (baseBody.response_format || baseBody.reasoning_effort)) {
    const retryBody = { ...baseBody };
    delete retryBody.response_format;
    delete retryBody.reasoning_effort;
    response = await send(retryBody);
  }
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Model gateway HTTP ${response.status}: ${detail.slice(0, 140)}`);
  }

  const json = (await response.json()) as {
    choices?: Array<{
      message?: {
        content?: string | Array<{ type?: string; text?: string }> | null;
        tool_calls?: Array<{
          function?: { name?: string; arguments?: string };
        }>;
      };
    }>;
    usage?: {
      prompt_tokens?: number;
      completion_tokens?: number;
      total_tokens?: number;
    };
  };

  const message = json.choices?.[0]?.message;
  const rawContent = message?.content;
  const text =
    typeof rawContent === "string"
      ? rawContent
      : Array.isArray(rawContent)
        ? rawContent.map((part) => (typeof part.text === "string" ? part.text : "")).join("")
        : undefined;

  const functionCalls = (message?.tool_calls ?? [])
    .map((tc) => {
      const name = tc.function?.name;
      if (!name) return null;
      let parsedArgs: Record<string, unknown> = {};
      try {
        const rawArgs = tc.function?.arguments;
        parsedArgs = rawArgs ? (JSON.parse(rawArgs) as Record<string, unknown>) : {};
      } catch {
        parsedArgs = {};
      }
      return { name, args: parsedArgs };
    })
    .filter((item): item is { name: string; args: Record<string, unknown> } => item !== null);

  return {
    text,
    functionCalls: functionCalls.length ? functionCalls : undefined,
    usageMetadata: {
      promptTokenCount: json.usage?.prompt_tokens ?? 0,
      candidatesTokenCount: json.usage?.completion_tokens ?? 0,
      totalTokenCount: json.usage?.total_tokens ?? 0,
    },
  } as unknown as GenerateContentResponse;
}

function safeError(error: unknown): string {
  const message = error instanceof Error ? error.message : "Gemini request failed";
  if (/failed query|insert into|update |delete from|usage_events|params:/i.test(message)) {
    return "The save did not finish.";
  }
  return message
    .replace(/Bearer\s+\S+/gi, "Bearer [key]")
    .replace(/AIza[\w-]{8,}/g, "[key]")
    .replace(/ya29\.[\w\-._]+/g, "[key]")
    .replace(/\b[a-f0-9]{32,}\b/gi, "[key]")
    .replace(/postgres(?:ql)?:\/\/\S+/gi, "[database]")
    .replace(/\b\d{5}[-\s]?\d{7}[-\s]?\d\b/g, "[id]")
    .slice(0, 180);
}

export { safeError };
