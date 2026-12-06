const VOICES = {
  ur: { languageCode: "ur-IN", name: "ur-IN-Wavenet-A" },
  en: { languageCode: "en-IN", name: "en-IN-Wavenet-A" },
} as const;

export const TTS_ENDPOINT = "https://texttospeech.googleapis.com/v1/text:synthesize";

export type SpeechLang = keyof typeof VOICES;
export type TtsMode = "credentials" | "api-key";

export function ttsVoice(lang: SpeechLang = "ur") {
  return VOICES[lang] ?? VOICES.ur;
}

export function ttsApiKey(): string | null {
  const dedicated = process.env.GOOGLE_TTS_API_KEY?.trim();
  if (dedicated) return dedicated;
  const shared = process.env.GEMINI_API_KEY?.trim();
  return shared || null;
}

export function ttsSynthRequest(text: string, lang: SpeechLang, apiKey: string) {
  const voice = ttsVoice(lang);
  return {
    url: TTS_ENDPOINT,
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: {
      input: { text },
      voice: { languageCode: voice.languageCode, name: voice.name },
      audioConfig: { audioEncoding: "MP3" as const, speakingRate: 0.92 },
    },
  };
}

export function ttsBaseUrl(): string | null {
  const raw = process.env.TTS_BASE_URL?.trim() || process.env.GEMINI_BASE_URL?.trim();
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

export function ttsGatewayKey(): string | null {
  return process.env.TTS_API_KEY?.trim() || process.env.GEMINI_API_KEY?.trim() || null;
}

export function ttsMode(): TtsMode | null {
  if (process.env.GOOGLE_TTS_API_KEY?.trim()) return "api-key";
  if (ttsBaseUrl() && ttsGatewayKey()) return "api-key";
  if (
    process.env.GOOGLE_CLOUD_TTS_CREDENTIALS ||
    process.env.GOOGLE_APPLICATION_CREDENTIALS ||
    process.env.TTS_USE_ADC === "1"
  ) {
    return "credentials";
  }
  if (process.env.GEMINI_API_KEY?.trim()) return "api-key";
  return null;
}

export function ttsConfigured(): boolean {
  return ttsMode() !== null;
}

function credentials(): { client_email: string; private_key: string } | undefined {
  const raw = process.env.GOOGLE_CLOUD_TTS_CREDENTIALS;
  if (!raw) return undefined;
  const parsed = JSON.parse(raw) as { client_email?: string; private_key?: string };
  if (!parsed.client_email || !parsed.private_key) {
    throw new Error("GOOGLE_CLOUD_TTS_CREDENTIALS is missing client_email or private_key.");
  }
  return { client_email: parsed.client_email, private_key: parsed.private_key };
}

function ttsLog(error: unknown): void {
  const raw = error instanceof Error ? error.message : "request failed";
  let message = raw;
  for (const secret of [
    process.env.GOOGLE_TTS_API_KEY?.trim(),
    process.env.TTS_API_KEY?.trim(),
    process.env.GEMINI_API_KEY?.trim(),
  ]) {
    if (secret) message = message.replaceAll(secret, "[key]");
  }
  message = message.replace(/AIza[\w-]{8,}/g, "[key]").replace(/key=[^&\s]+/gi, "key=[redacted]");
  console.error("Cloud TTS request failed", message);
}

export function splitSpeechChunks(text: string, maxChars = 420): string[] {
  const clean = text.replace(/\r\n/g, "\n").trim();
  if (!clean) return [];
  const cap = Math.max(80, maxChars);
  const segments: string[] = [];
  for (const line of clean.split(/\n+/)) {
    const trimmedLine = line.trim();
    if (!trimmedLine) continue;
    const parts = trimmedLine.match(/[^.!?؟۔]+[.!?؟۔]*/g) ?? [trimmedLine];
    for (const part of parts) {
      const sentence = part.trim();
      if (!sentence) continue;
      if (sentence.length <= cap) {
        segments.push(sentence);
        continue;
      }
      let rest = sentence;
      while (rest.length > cap) {
        let cut = rest.lastIndexOf(" ", cap);
        if (cut < Math.floor(cap * 0.4)) cut = cap;
        segments.push(rest.slice(0, cut).trim());
        rest = rest.slice(cut).trimStart();
      }
      if (rest) segments.push(rest);
    }
  }
  const chunks: string[] = [];
  let current = "";
  let total = 0;
  for (const seg of segments) {
    if (total + seg.length > 2200 && chunks.length > 0) break;
    const joined = current ? `${current} ${seg}` : seg;
    if (joined.length <= cap) {
      current = joined;
    } else {
      if (current) {
        chunks.push(current);
        total += current.length;
      }
      if (total + seg.length > 2200 && chunks.length > 0) {
        current = "";
        break;
      }
      current = seg.slice(0, cap);
    }
  }
  if (current) chunks.push(current);
  return chunks.slice(0, 6);
}

async function synthesizeWithApiKey(
  text: string,
  apiKey: string,
  lang: SpeechLang,
): Promise<{ audio: Buffer; voice: string; engine: "cloud" } | null> {
  const chunks = splitSpeechChunks(text, 420);
  if (!chunks.length) return null;
  try {
    const buffers = await Promise.all(
      chunks.map(async (chunk) => {
        const request = ttsSynthRequest(chunk, lang, apiKey);
        if (request.url.includes("?") || request.url.includes(apiKey)) return null;
        const response = await fetch(request.url, {
          method: "POST",
          headers: request.headers,
          body: JSON.stringify(request.body),
          signal: AbortSignal.timeout(15_000),
        });
        if (!response.ok) {
          console.error("Cloud TTS API key request was refused", response.status);
          return null;
        }
        const body = (await response.json()) as { audioContent?: string };
        return body.audioContent ? Buffer.from(body.audioContent, "base64") : null;
      }),
    );
    if (buffers.some((item) => item === null)) return null;
    return {
      audio: Buffer.concat(buffers as Buffer[]),
      voice: ttsVoice(lang).name,
      engine: "cloud",
    };
  } catch (error) {
    ttsLog(error);
    return null;
  }
}

async function synthesizeWithGateway(
  text: string,
  lang: SpeechLang,
): Promise<{ audio: Buffer; voice: string; engine: "cloud" } | null> {
  const baseUrl = ttsBaseUrl();
  const apiKey = ttsGatewayKey();
  if (!baseUrl || !apiKey) return null;
  const endpoint =
    baseUrl.endsWith("/tts") || baseUrl.endsWith("/audio/speech")
      ? baseUrl
      : `${baseUrl}/tts`;
  const model = process.env.TTS_MODEL?.trim() || "openai/tts-1";
  const voiceName = process.env.TTS_VOICE?.trim() || (lang === "ur" ? "nova" : "alloy");
  const clean = text.replace(/\r\n/g, "\n").trim().slice(0, 2200);
  if (!clean) return null;
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        text: clean,
        voice: voiceName,
        response_format: "mp3",
        speed: 0.95,
      }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) {
      console.error("Speech gateway request was refused", response.status);
      return null;
    }
    const contentType = response.headers.get("content-type") ?? "";
    if (contentType.includes("audio") || contentType.includes("octet-stream")) {
      const audio = Buffer.from(await response.arrayBuffer());
      if (!audio.length) return null;
      return { audio, voice: voiceName, engine: "cloud" };
    }
    const data = (await response.json()) as {
      audio?: string | { url?: string };
      url?: string;
      audioContent?: string;
    };
    if (typeof data.audioContent === "string" && data.audioContent) {
      return { audio: Buffer.from(data.audioContent, "base64"), voice: voiceName, engine: "cloud" };
    }
    const audioUrl =
      typeof data.audio === "string"
        ? data.audio
        : typeof data.audio?.url === "string"
          ? data.audio.url
          : typeof data.url === "string"
            ? data.url
            : null;
    if (!audioUrl) return null;
    const parsedUrl = new URL(audioUrl);
    if (parsedUrl.protocol !== "https:" && parsedUrl.hostname !== "127.0.0.1" && parsedUrl.hostname !== "localhost") {
      return null;
    }
    const fileRes = await fetch(audioUrl, { signal: AbortSignal.timeout(15_000) });
    if (!fileRes.ok) return null;
    const audio = Buffer.from(await fileRes.arrayBuffer());
    if (!audio.length) return null;
    return { audio, voice: voiceName, engine: "cloud" };
  } catch (error) {
    ttsLog(error);
    return null;
  }
}

export async function synthesizeSpeech(
  text: string,
  lang: SpeechLang = "ur",
): Promise<{ audio: Buffer; voice: string; engine: "cloud" } | null> {
  const mode = ttsMode();
  if (!mode) return null;
  const clipped = text.slice(0, 4500);
  const dedicated = process.env.GOOGLE_TTS_API_KEY?.trim();
  if (dedicated) {
    const cloud = await synthesizeWithApiKey(clipped, dedicated, lang);
    if (cloud) return cloud;
    if (ttsBaseUrl() && ttsGatewayKey()) return synthesizeWithGateway(clipped, lang);
    return null;
  }
  if (ttsBaseUrl() && ttsGatewayKey()) {
    return synthesizeWithGateway(clipped, lang);
  }
  if (mode === "api-key") {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) return null;
    return synthesizeWithApiKey(clipped, apiKey, lang);
  }

  const voice = ttsVoice(lang);
  try {
    const { TextToSpeechClient } = await import("@google-cloud/text-to-speech");
    const creds = credentials();
    const client = new TextToSpeechClient(creds ? { credentials: creds } : {});
    const [response] = await client.synthesizeSpeech({
      input: { text: clipped },
      voice: { languageCode: voice.languageCode, name: voice.name },
      audioConfig: { audioEncoding: "MP3", speakingRate: 0.92 },
    });
    if (!response.audioContent) return null;
    const audio = Buffer.isBuffer(response.audioContent)
      ? response.audioContent
      : Buffer.from(response.audioContent);
    return { audio, voice: voice.name, engine: "cloud" };
  } catch (error) {
    ttsLog(error);
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) return null;
    return synthesizeWithApiKey(clipped, apiKey, lang);
  }
}

export async function synthesizeUrdu(
  text: string,
): Promise<{ audio: Buffer; voice: string; engine: "cloud" } | null> {
  return synthesizeSpeech(text, "ur");
}
