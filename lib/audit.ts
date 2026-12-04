import { randomBytes } from "node:crypto";
import type { Part } from "@google/genai";
import { buildAudit, traceFromTools } from "@/lib/compose";
import type { AuditPayload, StoredDocument, TraceStep, VisaFile } from "@/lib/domain";
import { todayISO } from "@/lib/domain";
import { saveAudit } from "@/lib/db/repository";
import { sampleFile } from "@/lib/fixtures";
import { getClient, runGeminiAudit, safeError } from "@/lib/gemini";
import { isSampleText, packetText, parseSampleBundle } from "@/lib/sample-format";
import { storeUpload } from "@/lib/storage";
import { runTools } from "@/lib/tools";

export type AuditEvent =
  | { type: "status"; code: "reading" | "agent" | "tools" | "saving" }
  | { type: "tool"; step: TraceStep }
  | { type: "error"; message: string }
  | { type: "done"; audit: AuditPayload };

export interface UploadPart {
  name: string;
  mime: string;
  bytes: Buffer;
}

const MAX_FILES = 6;
const MAX_BYTES = 4 * 1024 * 1024;

function newId(): string {
  return `pw_${randomBytes(4).toString("hex")}`;
}

async function pdfText(bytes: Buffer): Promise<string> {
  const { extractText } = await import("unpdf");
  const extracted = await extractText(new Uint8Array(bytes), { mergePages: true });
  return extracted.text;
}

function demoNotes(engine: "gemini" | "demo-runtime", fallback?: string): { en: string; ur: string } {
  if (engine === "gemini") {
    return {
      en: "Demo file, fictional person. Gemini called the tools. The arithmetic is still the TypeScript checks, not the model's guess.",
      ur: "ڈیمو فائل، فرضی شخص۔ جیمنائی نے ٹولز کو بلایا۔ حساب ماڈل کا نہیں، ٹائپ اسکرپٹ چیکس کا ہے۔",
    };
  }
  const extra = fallback ? ` ${fallback}` : "";
  return {
      en: `Demo result. This person is fictional. Extraction came from the bundled sample, and the checks ran in TypeScript on this server. Connect GEMINI_API_KEY for a live multimodal audit.${extra}`,
    ur: "ڈیمو نتیجہ۔ شخص فرضی ہے اور اندراج نمونے کی فائل سے ہے۔ چاروں جانچیں اسی سرور پر ٹائپ اسکرپٹ میں چلیں۔ لائیو آڈٹ کے لیے GEMINI_API_KEY لگائیں۔",
  };
}

async function finish(args: {
  file: VisaFile;
  asOf: string;
  mode: "live" | "demo";
  engine: "gemini" | "demo-runtime";
  trace: TraceStep[];
  documents: StoredDocument[];
  prose?: { summaryEn?: string; summaryUr?: string; coverLetter?: string };
  tools?: ReturnType<typeof runTools>;
  emit: (event: AuditEvent) => void;
  fallbackNote?: string;
}): Promise<void> {
  args.emit({ type: "status", code: "saving" });
  const tools = args.tools ?? runTools(args.file, args.asOf);
  const notes = args.mode === "demo" ? demoNotes(args.engine, args.fallbackNote) : undefined;
  const audit = buildAudit({
    id: newId(),
    createdAt: new Date().toISOString(),
    asOf: args.asOf,
    file: args.file,
    tools,
    trace: args.trace,
    mode: args.mode,
    engine: args.engine,
    demoNoteEn: notes?.en,
    demoNoteUr: notes?.ur,
    documents: args.documents,
    prose: args.prose,
  });
  await saveAudit(audit);
  args.emit({ type: "done", audit });
}

async function localDemo(
  file: VisaFile,
  documents: StoredDocument[],
  emit: (event: AuditEvent) => void,
  fallbackNote?: string,
): Promise<void> {
  emit({ type: "status", code: "tools" });
  const asOf = todayISO();
  const started = Date.now();
  const tools = runTools(file, asOf);
  const load: TraceStep = {
    tool: "load_sample_file",
    titleEn: "Load the bundled sample",
    titleUr: "نمونے کی فائل کھولیں",
    invokedBy: "demo-fixture",
    ok: true,
    durationMs: 1,
    args: { caseId: file.id, fictional: true },
    resultSummaryEn: `${file.applicantName} is a fictional ${file.destination} file.`,
    resultSummaryUr: `${file.applicantName} کی فرضی فائل کھل گئی۔`,
    findingIds: [],
  };
  emit({ type: "tool", step: load });
  const trace = [
    load,
    ...traceFromTools(tools, "runtime", {
      detect_money_parking: Math.max(1, Date.now() - started),
    }),
  ];
  for (const step of trace.slice(1)) emit({ type: "tool", step });
  await finish({
    file,
    asOf,
    mode: "demo",
    engine: "demo-runtime",
    trace,
    documents,
    tools,
    emit,
    fallbackNote,
  });
}

export async function runDemo(caseId: string, emit: (event: AuditEvent) => void): Promise<void> {
  const file = sampleFile(caseId);
  if (!file) {
    emit({ type: "error", message: "Unknown demo. Choose Fatima or Hassan." });
    return;
  }
  emit({ type: "status", code: "reading" });
  const documents: StoredDocument[] = [
    {
      name: `${file.id}-packet.txt`,
      mime: "text/plain",
      sha256: "fixture",
      bytes: packetText(file).length,
      storage: "fixture",
    },
  ];
  if (!getClient()) {
    await localDemo(file, documents, emit);
    return;
  }
  emit({ type: "status", code: "agent" });
  try {
    const asOf = todayISO();
    const result = await runGeminiAudit({
      file,
      asOf,
      onStep: (step) => emit({ type: "tool", step }),
      parts: [
        {
          text: `This is a fictional Parwaaz sample. The file has already been extracted. Call the four check tools, then submit_report. Do not change the numbers.\n\n${packetText(file)}`,
        },
      ],
    });
    await finish({
      file: result.file,
      asOf,
      mode: "demo",
      engine: "gemini",
      trace: result.trace,
      documents,
      tools: result.tools,
      prose: result.prose,
      emit,
    });
  } catch (error) {
    await localDemo(file, documents, emit, `Gemini did not complete (${safeError(error)}).`);
  }
}

export async function runUpload(files: UploadPart[], emit: (event: AuditEvent) => void): Promise<void> {
  if (!files.length) {
    emit({ type: "error", message: "Choose at least one PDF, photo, or sample .txt file." });
    return;
  }
  if (files.length > MAX_FILES) {
    emit({ type: "error", message: `Upload up to ${MAX_FILES} files.` });
    return;
  }
  for (const file of files) {
    if (file.bytes.length > MAX_BYTES) {
      emit({
        type: "error",
        message: `${file.name} is over 4 MB. Vercel requests cap the body near 4.5 MB, so keep each file smaller.`,
      });
      return;
    }
  }

  emit({ type: "status", code: "reading" });
  const documents: StoredDocument[] = [];
  for (const file of files) {
    documents.push(await storeUpload(file.name, file.bytes, file.mime));
  }

  const texts: string[] = [];
  const modelParts: Part[] = [
    {
      text: "Read every document. If they are a Parwaaz sample, keep the fictional label. Then call submit_extracted_file with JSON, then the four checks, then submit_report.",
    },
  ];

  for (const file of files) {
    if (file.mime === "text/plain" || file.name.endsWith(".txt")) {
      const text = file.bytes.toString("utf8");
      texts.push(text);
      modelParts.push({ text: `Document ${file.name}:\n${text.slice(0, 100_000)}` });
    } else if (file.mime === "application/pdf") {
      try {
        const text = await pdfText(file.bytes);
        texts.push(text);
        modelParts.push({ text: `Text extracted from ${file.name}:\n${text.slice(0, 100_000)}` });
      } catch (error) {
        console.error("PDF text extraction failed", error);
      }
      modelParts.push({
        inlineData: { mimeType: "application/pdf", data: file.bytes.toString("base64") },
      });
    } else if (file.mime.startsWith("image/")) {
      modelParts.push({
        inlineData: { mimeType: file.mime, data: file.bytes.toString("base64") },
      });
    } else {
      emit({ type: "error", message: `${file.name} is not a PDF, image, or text file.` });
      return;
    }
  }

  const joined = texts.join("\n");
  const sample = isSampleText(joined) ? safeParse(joined) : null;
  const client = getClient();

  if (!client) {
    if (!sample) {
      emit({
        type: "error",
        message:
          "GEMINI_API_KEY is not set, so a photo or a real bank PDF cannot be read. Use Try demo, or upload the sample packet (.txt or the sample PDFs).",
      });
      return;
    }
    await localDemo(sample, documents, emit);
    return;
  }

  emit({ type: "status", code: "agent" });
  try {
    const asOf = todayISO();
    const result = await runGeminiAudit({
      file: sample,
      asOf,
      parts: modelParts,
      onStep: (step) => emit({ type: "tool", step }),
    });
    await finish({
      file: result.file,
      asOf,
      mode: sample ? "demo" : "live",
      engine: "gemini",
      trace: result.trace,
      documents,
      tools: result.tools,
      prose: result.prose,
      emit,
    });
  } catch (error) {
    if (sample) {
      await localDemo(sample, documents, emit, `Gemini did not complete (${safeError(error)}).`);
      return;
    }
    emit({
      type: "error",
      message: `The Gemini audit did not finish. ${safeError(error)}`,
    });
  }
}

function safeParse(text: string): VisaFile | null {
  try {
    return parseSampleBundle(text);
  } catch (error) {
    console.error("Sample parse failed", error);
    return null;
  }
}
