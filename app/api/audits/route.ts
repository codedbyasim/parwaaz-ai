import { runDemo, runUpload, type AuditEvent, type UploadPart } from "@/lib/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function streamEvents(work: (emit: (event: AuditEvent) => void) => Promise<void>) {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const emit = (event: AuditEvent) => {
        controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      };
      try {
        await work(emit);
      } catch (error) {
        const message = error instanceof Error ? error.message : "The audit failed.";
        emit({ type: "error", message });
      } finally {
        controller.close();
      }
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}

export async function POST(request: Request) {
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    const body = (await request.json()) as { demo?: string };
    if (!body.demo) {
      return Response.json({ error: "Send a demo id or upload files." }, { status: 400 });
    }
    return streamEvents((emit) => runDemo(body.demo ?? "", emit));
  }

  const form = await request.formData();
  const files: UploadPart[] = [];
  for (const value of form.getAll("files")) {
    if (!(value instanceof File)) continue;
    const bytes = Buffer.from(await value.arrayBuffer());
    files.push({ name: value.name, mime: value.type || "application/octet-stream", bytes });
  }
  return streamEvents((emit) => runUpload(files, emit));
}
