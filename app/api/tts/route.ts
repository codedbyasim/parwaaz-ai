import { synthesizeUrdu, ttsConfigured } from "@/lib/tts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function POST(request: Request) {
  const body = (await request.json()) as { text?: string };
  const text = (body.text ?? "").trim();
  if (!text) return Response.json({ error: "No text to speak." }, { status: 400 });
  if (!ttsConfigured()) {
    return Response.json({
      fallback: true,
      reason: "Google Cloud Text-to-Speech is not configured. Playing with the browser voice.",
      text: text.slice(0, 4500),
    });
  }
  try {
    const spoken = await synthesizeUrdu(text);
    if (!spoken) {
      return Response.json({
        fallback: true,
        reason: "Cloud TTS returned no audio. Playing with the browser voice.",
        text: text.slice(0, 4500),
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
    console.error("TTS failed", error);
    return Response.json({
      fallback: true,
      reason: "Cloud TTS failed. Playing with the browser voice.",
      text: text.slice(0, 4500),
    });
  }
}
