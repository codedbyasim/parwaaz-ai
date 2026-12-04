const VOICE = "ur-IN-Wavenet-A";

export type TtsMode = "credentials" | "api-key";

export function ttsMode(): TtsMode | null {
  if (
    process.env.GOOGLE_CLOUD_TTS_CREDENTIALS ||
    process.env.GOOGLE_APPLICATION_CREDENTIALS ||
    process.env.TTS_USE_ADC === "1"
  ) {
    return "credentials";
  }
  if (process.env.GEMINI_API_KEY) return "api-key";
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

async function synthesizeWithApiKey(
  text: string,
  apiKey: string,
): Promise<{ audio: Buffer; voice: string } | null> {
  try {
    const response = await fetch("https://texttospeech.googleapis.com/v1/text:synthesize", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        input: { text },
        voice: { languageCode: "ur-IN", name: VOICE },
        audioConfig: { audioEncoding: "MP3", speakingRate: 0.92 },
      }),
      signal: AbortSignal.timeout(12_000),
    });
    if (!response.ok) {
      console.error("Cloud TTS API key request was refused", response.status);
      return null;
    }
    const body = (await response.json()) as { audioContent?: string };
    if (!body.audioContent) return null;
    return { audio: Buffer.from(body.audioContent, "base64"), voice: VOICE };
  } catch (error) {
    console.error("Cloud TTS API key request failed", error instanceof Error ? error.message : "request failed");
    return null;
  }
}

export async function synthesizeUrdu(
  text: string,
): Promise<{ audio: Buffer; voice: string } | null> {
  const mode = ttsMode();
  if (!mode) return null;
  const clipped = text.slice(0, 4500);
  if (mode === "api-key") {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return null;
    return synthesizeWithApiKey(clipped, apiKey);
  }

  try {
    const { TextToSpeechClient } = await import("@google-cloud/text-to-speech");
    const creds = credentials();
    const client = new TextToSpeechClient(creds ? { credentials: creds } : {});
    const [response] = await client.synthesizeSpeech({
      input: { text: clipped },
      voice: { languageCode: "ur-IN", name: VOICE },
      audioConfig: { audioEncoding: "MP3", speakingRate: 0.92 },
    });
    if (!response.audioContent) return null;
    const audio = Buffer.isBuffer(response.audioContent)
      ? response.audioContent
      : Buffer.from(response.audioContent);
    return { audio, voice: VOICE };
  } catch (error) {
    console.error("Cloud TTS credentials failed", error instanceof Error ? error.message : "request failed");
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return null;
    return synthesizeWithApiKey(clipped, apiKey);
  }
}
