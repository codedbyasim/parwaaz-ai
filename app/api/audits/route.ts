import { demoBodySchema } from "@/lib/api-schemas";
import { runDemo, runUpload, type AuditEvent, type UploadPart } from "@/lib/audit";
import { DESTINATIONS, type Destination } from "@/lib/domain";
import { allowRate, clearOwnerAudits } from "@/lib/db/repository";
import { clearOwnerCookie, currentOrNewOwner, readOwnerHash } from "@/lib/owner";
import { clientIp, logError, MAX_BYTES, MAX_FILES, validateUpload } from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function streamEvents(
  work: (emit: (event: AuditEvent) => void) => Promise<void>,
  setCookie: string | null,
  signal?: AbortSignal,
) {
  const encoder = new TextEncoder();
  let closed = Boolean(signal?.aborted);
  const stream = new ReadableStream({
    async start(controller) {
      const onAbort = () => {
        closed = true;
        try {
          controller.close();
        } catch {
          // Stream already closed or cancelled.
        }
      };
      signal?.addEventListener("abort", onAbort, { once: true });
      const emit = (event: AuditEvent) => {
        if (closed || signal?.aborted) return;
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
        } catch {
          closed = true;
        }
      };
      try {
        await work(emit);
      } catch (error) {
        logError("audit", error);
        emit({ type: "error", message: "The check stopped. Nothing sensitive was written to the log." });
      } finally {
        signal?.removeEventListener("abort", onAbort);
        if (!closed) {
          closed = true;
          try {
            controller.close();
          } catch {
            // Stream already closed.
          }
        }
      }
    },
    cancel() {
      closed = true;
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
  const contentType = request.headers.get("content-type") ?? "";
  const isDemo = contentType.includes("application/json");
  const isMultipart = contentType.includes("multipart/form-data");
  if (!isDemo && !isMultipart) {
    return Response.json({ error: "Send a practice file choice or upload PDF and photos." }, { status: 400 });
  }
  const allowed = await allowRate(isDemo ? "demo" : "audit", clientIp(request)).catch(() => true);
  if (!allowed) {
    return Response.json(
      { error: "Too many checks from this network. Wait a few minutes and try again." },
      { status: 429 },
    );
  }
  const owner = await currentOrNewOwner();
  if (isDemo) {
    const json = await request.json().catch(() => null);
    const parsed = demoBodySchema.safeParse(json);
    if (!parsed.success) {
      return Response.json({ error: "Choose Fatima's file or Hassan's file." }, { status: 400 });
    }
    return streamEvents((emit) => runDemo(parsed.data.demo, emit, owner.hash), owner.setCookie, request.signal);
  }
  const form = await request.formData().catch(() => null);
  if (!form) {
    return Response.json({ error: "Could not read the uploaded form. Try selecting the files again." }, { status: 400 });
  }
  const rawDestination = form.get("destination");
  const destinationHint =
    typeof rawDestination === "string" && (DESTINATIONS as readonly string[]).includes(rawDestination)
      ? (rawDestination as Destination)
      : undefined;
  const rawEntries = form.getAll("files").filter((v): v is File => v instanceof File);
  if (!rawEntries.length) return Response.json({ error: "Choose a PDF or a photo first." }, { status: 400 });
  if (rawEntries.length > MAX_FILES) {
    return Response.json({ error: "Six files at a time. Remove the extra one." }, { status: 400 });
  }
  const files: UploadPart[] = [];
  let totalBytes = 0;
  for (const value of rawEntries) {
    const name = value.name || "document";
    if (value.size > MAX_BYTES) {
      return Response.json(
        { error: `${name} is over 4 MB. Photograph the page or export a smaller PDF.` },
        { status: 400 },
      );
    }
    if (totalBytes + value.size > 4 * 1024 * 1024) {
      return Response.json({ error: "The papers together are over 4 MB. Send fewer pages." }, { status: 400 });
    }
    totalBytes += value.size;
    const bytes = Buffer.from(await value.arrayBuffer());
    const problem = validateUpload(name, bytes);
    if (problem) return Response.json({ error: problem }, { status: 400 });
    files.push({ name, mime: value.type || "application/octet-stream", bytes });
  }
  return streamEvents(
    (emit) => runUpload(files, emit, owner.hash, destinationHint),
    owner.setCookie,
    request.signal,
  );
}

export async function DELETE() {
  const ownerHash = await readOwnerHash();
  let deleted = 0;
  if (ownerHash) {
    try {
      deleted = await clearOwnerAudits(ownerHash);
    } catch (error) {
      logError("clear-audits", error);
      return Response.json({ error: "Could not clear readings right now." }, { status: 500 });
    }
  }
  const headers = new Headers({
    "Cache-Control": "no-store",
    "Set-Cookie": clearOwnerCookie(),
  });
  return Response.json({ cleared: true, deleted }, { headers });
}
