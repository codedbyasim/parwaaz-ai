import { ttsBodySchema } from "@/lib/api-schemas";
import { allowRate } from "@/lib/db/repository";
import { clientIp, logError } from "@/lib/security";
import { synthesizeSpeech, ttsConfigured, type SpeechLang } from "@/lib/tts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function POST(request: Request) {
  const allowed = await allowRate("tts", clientIp(request)).catch(() => true);
  if (!allowed) {
    return Response.json(
      { fallback: true, reason: "Too many voice requests. The text is still on the page.", text: "" },
      { status: 429 },
    );
  }
  const json = await request.json().catch(() => null);
  const parsed = ttsBodySchema.safeParse(json);
  if (!parsed.success) {
    return Response.json({ error: "There is no briefing text to speak." }, { status: 400 });
  }
  const text = parsed.data.text;
  if (!ttsConfigured()) {
    return Response.json({
      fallback: true,
      reason: "Cloud voice is not configured. Playing with the browser voice.",
      text,
    });
  }
  try {
    const lang: SpeechLang = parsed.data.lang === "en" ? "en" : "ur";
    const spoken = await synthesizeSpeech(text, lang);
    if (!spoken) {
      return Response.json({
        fallback: true,
        reason: "Cloud voice did not answer. Playing with the browser voice.",
        text,
      });
    }
    return new Response(new Uint8Array(spoken.audio), {
      headers: {
        "Content-Type": "audio/mpeg",
        "X-Parwaaz-Voice": spoken.voice,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    logError("tts", error);
    return Response.json({
      fallback: true,
      reason: "Cloud voice failed. Playing with the browser voice.",
      text,
    });
  }
}
