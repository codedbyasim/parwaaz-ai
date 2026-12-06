import assert from "node:assert/strict";
import test from "node:test";
import { splitSpeechChunks, synthesizeSpeech, ttsApiKey, ttsMode, ttsSynthRequest, ttsVoice, TTS_ENDPOINT } from "./tts";

const KEYS = [
  "GOOGLE_TTS_API_KEY",
  "GEMINI_API_KEY",
  "GEMINI_BASE_URL",
  "TTS_BASE_URL",
  "TTS_API_KEY",
  "TTS_MODEL",
  "TTS_VOICE",
  "GOOGLE_CLOUD_TTS_CREDENTIALS",
  "GOOGLE_APPLICATION_CREDENTIALS",
  "TTS_USE_ADC",
] as const;

function snapshot() {
  return Object.fromEntries(KEYS.map((key) => [key, process.env[key]])) as Record<(typeof KEYS)[number], string | undefined>;
}

function restore(saved: Record<(typeof KEYS)[number], string | undefined>) {
  for (const key of KEYS) {
    if (saved[key] === undefined) delete process.env[key];
    else process.env[key] = saved[key];
  }
}

test("Cloud TTS prefers the dedicated key and keeps it out of the URL", () => {
  const saved = snapshot();
  try {
    for (const key of KEYS) delete process.env[key];
    assert.equal(ttsMode(), null);
    assert.equal(ttsApiKey(), null);

    process.env.GEMINI_API_KEY = "gemini-test-key";
    process.env.GOOGLE_TTS_API_KEY = "tts-test-key";
    assert.equal(ttsMode(), "api-key");
    assert.equal(ttsApiKey(), "tts-test-key");

    const english = ttsSynthRequest("Hello", "en", "tts-test-key");
    assert.equal(english.url, TTS_ENDPOINT);
    assert.equal(english.url.includes("?"), false);
    assert.equal(english.url.includes("tts-test-key"), false);
    assert.equal(english.headers["x-goog-api-key"], "tts-test-key");
    assert.equal(english.body.voice.languageCode, "en-IN");
    assert.match(english.body.voice.name, /^en-IN-(Wavenet|Standard)-/);

    const urdu = ttsSynthRequest("سلام", "ur", "tts-test-key");
    assert.equal(urdu.body.voice.languageCode, "ur-IN");
    assert.match(urdu.body.voice.name, /^ur-IN-(Wavenet|Standard)-/);
    assert.equal(urdu.body.voice.name.includes("ur-PK"), false);
    assert.deepEqual(ttsVoice("ur"), { languageCode: "ur-IN", name: "ur-IN-Wavenet-A" });
    assert.deepEqual(ttsVoice("en"), { languageCode: "en-IN", name: "en-IN-Wavenet-A" });
  } finally {
    restore(saved);
  }
});

test("splitSpeechChunks splits Urdu and English cleanly without dropping sentences", () => {
  assert.deepEqual(splitSpeechChunks("   "), []);

  const urdu = [
    "فاطمہ نور ایک فرضی نمونہ ہے۔ یہ حقیقی شخص نہیں۔",
    "فائل کا اسکور بائیس ہے، سو میں سے۔ یہ برطانیہ کی طالب علم ویزا کے لیے ہے۔",
    "پہلا مسئلہ: اٹھائیس دن کی مدت کے اندر بڑی نقد رقم آئی ہے۔",
    "دوسرا مسئلہ: این او سی پر نام شناختی کارڈ سے نہیں ملتا۔",
    "تیسرا مسئلہ: پرانے وزیٹر انکار کا جواب کور لیٹر میں شامل کریں۔",
  ].join("\n");
  const urChunks = splitSpeechChunks(urdu, 120);
  assert.ok(urChunks.length >= 2);
  assert.ok(urChunks.every((chunk) => chunk.length <= 120));
  assert.match(urChunks.join(" "), /فاطمہ نور/);
  assert.match(urChunks.join(" "), /کور لیٹر/);

  const english = [
    "File health is 22 out of 100 for UK Student visa.",
    "First issue: a large cash credit arrived inside the 28-day window.",
    "Second issue: the NOC name does not match the CNIC.",
    "Third issue: declare the prior visitor refusal honestly.",
  ].join(" ");
  const enChunks = splitSpeechChunks(english, 110);
  assert.ok(enChunks.length >= 2);
  assert.ok(enChunks.every((chunk) => chunk.length <= 110));
  assert.match(enChunks.join(" "), /declare the prior visitor refusal honestly/);
});

test("synthesizeSpeech uses configured speech gateway and handles binary or URL responses", async () => {
  const saved = snapshot();
  const originalFetch = globalThis.fetch;
  try {
    for (const key of KEYS) delete process.env[key];
    process.env.GEMINI_BASE_URL = "https://gateway.example.com/v1";
    process.env.GEMINI_API_KEY = "gateway-token";

    const calls: string[] = [];
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      calls.push(url);
      if (url.endsWith("/tts")) {
        return new Response(JSON.stringify({ audio: "https://cdn.example.com/out.mp3" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      return new Response(Buffer.from("ID3mockmp3"), {
        status: 200,
        headers: { "Content-Type": "audio/mpeg" },
      });
    }) as typeof fetch;

    const result = await synthesizeSpeech("فائل کا اسکور بائیس ہے۔", "ur");
    assert.ok(result);
    assert.equal(result.engine, "cloud");
    assert.equal(result.audio.toString(), "ID3mockmp3");
    assert.deepEqual(calls, ["https://gateway.example.com/v1/tts", "https://cdn.example.com/out.mp3"]);
  } finally {
    globalThis.fetch = originalFetch;
    restore(saved);
  }
});
