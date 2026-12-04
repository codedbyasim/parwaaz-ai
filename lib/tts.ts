export function ttsConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CLOUD_TTS_CREDENTIALS ||
      process.env.GOOGLE_APPLICATION_CREDENTIALS ||
      process.env.TTS_USE_ADC === "1",
  );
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

export async function synthesizeUrdu(
  text: string,
): Promise<{ audio: Buffer; voice: string } | null> {
  if (!ttsConfigured()) return null;
  const { TextToSpeechClient } = await import("@google-cloud/text-to-speech");
  const creds = credentials();
  const client = new TextToSpeechClient(creds ? { credentials: creds } : {});
  const [response] = await client.synthesizeSpeech({
    input: { text: text.slice(0, 4500) },
    voice: { languageCode: "ur-IN", name: "ur-IN-Wavenet-A" },
    audioConfig: { audioEncoding: "MP3", speakingRate: 0.92 },
  });
  if (!response.audioContent) return null;
  const audio = Buffer.isBuffer(response.audioContent)
    ? response.audioContent
    : Buffer.from(response.audioContent);
  return { audio, voice: "ur-IN-Wavenet-A" };
}
