import { demoBodySchema } from "@/lib/api-schemas";
import { runDemo, runUpload, type AuditEvent, type UploadPart } from "@/lib/audit";
import { allowRate } from "@/lib/db/repository";
import { currentOrNewOwner } from "@/lib/owner";
import { clientIp, logError, MAX_FILES, validateUpload } from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function streamEvents(
  work: (emit: (event: AuditEvent) => void) => Promise<void>,
  setCookie: string | null,
) {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const emit = (event: AuditEvent) => {
        controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      };
      try {
        await work(emit);
      } catch (error) {
        logError("audit", error);
        emit({ type: "error", message: "The check stopped. Nothing sensitive was written to the log." });
      } finally {
        controller.close();
      }
    },
  });
  const headers = new Headers({
    "Content-Type": "application/x-ndjson; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Accel-Buffering": "no",
  });
  if (setCookie) headers.set("Set-Cookie", setCookie);
  return new Response(stream, { headers });
}

export async function POST(request: Request) {
  const allowed = await allowRate("audit", clientIp(request)).catch(() => true);
  if (!allowed) {
    return Response.json(
      { error: "Too many checks from this network. Wait a few minutes and try again." },
      { status: 429 },
    );
  }
  const owner = await currentOrNewOwner();
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    const json = await request.json().catch(() => null);
    const parsed = demoBodySchema.safeParse(json);
    if (!parsed.success) {
      return Response.json({ error: "Choose Fatima's file or Hassan's file." }, { status: 400 });
    }
    return streamEvents((emit) => runDemo(parsed.data.demo, emit, owner.hash), owner.setCookie);
  }
  if (!contentType.includes("multipart/form-data")) {
    return Response.json({ error: "Send a practice file choice or upload PDF and photos." }, { status: 400 });
  }
  const form = await request.formData();
  const files: UploadPart[] = [];
  for (const value of form.getAll("files")) {
    if (!(value instanceof File)) continue;
    const bytes = Buffer.from(await value.arrayBuffer());
    const problem = validateUpload(value.name || "document", bytes);
    if (problem) return Response.json({ error: problem }, { status: 400 });
    files.push({ name: value.name || "document", mime: value.type || "application/octet-stream", bytes });
  }
  if (!files.length) return Response.json({ error: "Choose a PDF or a photo first." }, { status: 400 });
  if (files.length > MAX_FILES) {
    return Response.json({ error: "Six files at a time. Remove the extra one." }, { status: 400 });
  }
  if (files.reduce((sum, file) => sum + file.bytes.length, 0) > 4 * 1024 * 1024) {
    return Response.json({ error: "The papers together are over 4 MB. Send fewer pages." }, { status: 400 });
  }
  return streamEvents((emit) => runUpload(files, emit, owner.hash), owner.setCookie);
}
