import {
  FunctionCallingConfigMode,
  GoogleGenAI,
  Type,
  type Content,
  type FunctionDeclaration,
  type Part,
} from "@google/genai";
import type { Finding, TraceStep, VisaFile } from "@/lib/domain";
import {
  checkCrossDocumentConsistency,
  checkFundsAgainstSubsistence,
  detectMoneyParking,
  mapRefusalClauses,
  type ToolBundle,
} from "@/lib/tools";
import { visaFileSchema } from "@/lib/schema";

const CHECKS = [
  "detect_money_parking",
  "check_cross_document_consistency",
  "check_funds_against_subsistence",
  "map_refusal_clauses",
] as const;

const TITLES: Record<string, { en: string; ur: string }> = {
  submit_extracted_file: { en: "Read the documents", ur: "دستاویزات پڑھیں" },
  detect_money_parking: { en: "Balance and lump-sum check", ur: "بیلنس اور اچانک بڑی رقم" },
  check_cross_document_consistency: { en: "Name and number consistency", ur: "نام اور نمبر کی مطابقت" },
  check_funds_against_subsistence: { en: "Funds against the subsistence rule", ur: "رقم بمقابلہ مطلوبہ اخراجات" },
  map_refusal_clauses: { en: "Refusal clause mapping", ur: "انکار کی شق" },
  submit_report: { en: "Write the briefing and cover letter", ur: "بریفنگ اور کور لیٹر" },
};

export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash";

export type GeminiMode = "api-key" | "vertex-express" | "vertex";

/** Vertex express mode is selected only by the literal true, matching @google/genai. */
export function vertexExpressEnabled(): boolean {
  return (process.env.GOOGLE_GENAI_USE_VERTEXAI ?? "").trim().toLowerCase() === "true";
}

export function geminiModel(): string {
  const configured = process.env.GEMINI_MODEL?.trim();
  return configured || DEFAULT_GEMINI_MODEL;
}

export function geminiMode(): GeminiMode | null {
  if (process.env.GEMINI_API_KEY) {
    return vertexExpressEnabled() ? "vertex-express" : "api-key";
  }
  if (process.env.GOOGLE_CLOUD_PROJECT) return "vertex";
  return null;
}

export function getClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey && vertexExpressEnabled()) {
    // Express-mode keys are rejected by generativelanguage.googleapis.com.
    // v1 on aiplatform.googleapis.com is the endpoint that accepts them.
    return new GoogleGenAI({
      vertexai: true,
      apiKey,
      apiVersion: "v1",
    });
  }
  if (apiKey) {
    return new GoogleGenAI({ apiKey });
  }
  if (process.env.GOOGLE_CLOUD_PROJECT) {
    return new GoogleGenAI({
      vertexai: true,
      project: process.env.GOOGLE_CLOUD_PROJECT,
      location: process.env.GOOGLE_CLOUD_LOCATION || "us-central1",
    });
  }
  return null;
}

const declarations: FunctionDeclaration[] = [
  {
    name: "submit_extracted_file",
    description:
      "Submit the visa file you read from the documents. Copy numbers exactly. Do not invent a balance, a name, or a refusal.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        extractionJson: {
          type: Type.STRING,
          description: "A JSON object matching the VisaFile schema in the prompt.",
        },
      },
      required: ["extractionJson"],
    },
  },
  {
    name: "detect_money_parking",
    description:
      "Run the deterministic balance and lump-sum check on the extracted file. Call this after extraction. Arguments are ignored; the server uses the extracted file.",
    parameters: { type: Type.OBJECT, properties: {} },
  },
  {
    name: "check_cross_document_consistency",
    description:
      "Run the Levenshtein name and exact number consistency check on the extracted file.",
    parameters: { type: Type.OBJECT, properties: {} },
  },
  {
    name: "check_funds_against_subsistence",
    description:
      "Compare seasoned funds with the UK Student maintenance rule or the France reference amount.",
    parameters: { type: Type.OBJECT, properties: {} },
  },
  {
    name: "map_refusal_clauses",
    description:
      "Map any refusal letter onto known visa-rule clauses. Call this even when you think there is no refusal.",
    parameters: { type: Type.OBJECT, properties: {} },
  },
  {
    name: "submit_report",
    description:
      "Write the plain-language briefing and an honest cover letter. Do not claim the file meets a rule when a tool reported a shortfall or a critical finding.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        summaryEn: { type: Type.STRING },
        summaryUr: {
          type: Type.STRING,
          description: "Plain Urdu in short sentences, for text-to-speech to a parent. No legal jargon.",
        },
        coverLetter: {
          type: Type.STRING,
          description: "Formal English letter. If the tools found a shortfall, the letter must say so.",
        },
      },
      required: ["summaryEn", "summaryUr", "coverLetter"],
    },
  },
];

const SYSTEM = `You are the document reader for Parwaaz, a visa-file audit for Pakistani applicants.
You do not decide the visa. You read the papers and call tools.
The tools are deterministic TypeScript. Their numbers win over yours.
Never invent a transaction, a name, or a refusal.
If the papers say the person is a fictional sample, keep that fact in the English summary.
Write Urdu in simple sentences a parent can follow by ear.
This is not legal advice.`;

function safeError(error: unknown): string {
  const message = error instanceof Error ? error.message : "Gemini request failed";
  if (/failed query|insert into|update |delete from|usage_events|params:/i.test(message)) {
    return "The save did not finish.";
  }
  return message
    .replace(/AIza[\w-]{8,}/g, "[key]")
    .replace(/ya29\.[\w\-._]+/g, "[key]")
    .replace(/postgres(?:ql)?:\/\/\S+/gi, "[database]")
    .replace(/\b\d{5}[-\s]?\d{7}[-\s]?\d\b/g, "[id]")
    .slice(0, 180);
}

export interface GeminiRun {
  file: VisaFile;
  tools: ToolBundle;
  trace: TraceStep[];
  prose?: { summaryEn?: string; summaryUr?: string; coverLetter?: string };
}

function emptyBundle(file: VisaFile, asOf: string): ToolBundle {
  const parking = detectMoneyParking(file);
  const consistency = checkCrossDocumentConsistency(file);
  const funds = checkFundsAgainstSubsistence(file, asOf, parking.data?.seasonedMinPkr ?? null);
  const refusal = mapRefusalClauses(file);
  return {
    parking,
    consistency,
    funds,
    refusal,
    findings: [],
  };
}

function rebuildFindings(tools: ToolBundle): Finding[] {
  return [
    ...tools.parking.findings,
    ...tools.funds.findings,
    ...tools.consistency.findings,
    ...tools.refusal.findings,
  ];
}

export async function runGeminiAudit(args: {
  file: VisaFile | null;
  asOf: string;
  parts: Part[];
  onStep: (step: TraceStep) => void;
}): Promise<GeminiRun> {
  const client = getClient();
  if (!client) throw new Error("Gemini is not configured.");

  let file = args.file;
  let tools: ToolBundle | null = null;
  const called = new Set<string>();
  const trace: TraceStep[] = [];
  let prose: GeminiRun["prose"];

  const contents: Content[] = [{ role: "user", parts: args.parts }];

  const runCheck = (name: string) => {
    if (!file) {
      return { error: "Call submit_extracted_file before the checks." };
    }
    if (!tools) tools = emptyBundle(file, args.asOf);
    if (name === "detect_money_parking") {
      tools.parking = detectMoneyParking(file);
      return { summary: tools.parking.summaryEn, findings: tools.parking.findings, data: tools.parking.data };
    }
    if (name === "check_cross_document_consistency") {
      tools.consistency = checkCrossDocumentConsistency(file);
      return { summary: tools.consistency.summaryEn, findings: tools.consistency.findings, data: tools.consistency.data };
    }
    if (name === "check_funds_against_subsistence") {
      tools.funds = checkFundsAgainstSubsistence(file, args.asOf, tools.parking.data?.seasonedMinPkr ?? null);
      return { summary: tools.funds.summaryEn, findings: tools.funds.findings, data: tools.funds.data };
    }
    tools.refusal = mapRefusalClauses(file);
    return { summary: tools.refusal.summaryEn, findings: tools.refusal.findings, data: tools.refusal.data };
  };

  for (let turn = 0; turn < 8; turn += 1) {
    const missing = CHECKS.filter((name) => !called.has(name));
    const allowed = !file
      ? ["submit_extracted_file"]
      : missing.length
        ? [...missing]
        : ["submit_report"];

    const response = await client.models.generateContent({
      model: geminiModel(),
      contents,
      config: {
        systemInstruction: SYSTEM,
        temperature: 0.2,
        maxOutputTokens: 8192,
        tools: [{ functionDeclarations: declarations }],
        toolConfig: {
          functionCallingConfig: {
            mode: FunctionCallingConfigMode.ANY,
            allowedFunctionNames: allowed,
          },
        },
      },
    });

    const calls = response.functionCalls ?? [];
    const modelContent = response.candidates?.[0]?.content;
    if (modelContent) contents.push(modelContent);
    else if (calls.length) {
      contents.push({
        role: "model",
        parts: calls.map((call) => ({
          functionCall: { name: call.name, args: call.args, id: call.id },
        })),
      });
    }

    if (!calls.length) {
      contents.push({
        role: "user",
        parts: [{ text: `Call one of these tools now: ${allowed.join(", ")}.` }],
      });
      continue;
    }

    const responseParts: Part[] = [];
    for (const call of calls) {
      const name = call.name ?? "unknown";
      const started = Date.now();
      let ok = true;
      let output: unknown;
      try {
        if (name === "submit_extracted_file") {
          const raw = call.args?.extractionJson;
          const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
          const result = visaFileSchema.safeParse(parsed);
          if (!result.success) {
            ok = false;
            output = { error: result.error.issues.slice(0, 6).map((issue) => issue.message) };
          } else {
            file = result.data;
            output = { accepted: true, applicant: file.applicantName, destination: file.destination };
          }
        } else if (name === "submit_report") {
          prose = {
            summaryEn: String(call.args?.summaryEn ?? ""),
            summaryUr: String(call.args?.summaryUr ?? ""),
            coverLetter: String(call.args?.coverLetter ?? ""),
          };
          output = { accepted: true };
        } else if (CHECKS.includes(name as (typeof CHECKS)[number])) {
          output = runCheck(name);
          called.add(name);
        } else {
          ok = false;
          output = { error: `Unknown tool ${name}` };
        }
      } catch (error) {
        ok = false;
        output = { error: safeError(error) };
      }

      const findings = Array.isArray((output as { findings?: Finding[] })?.findings)
        ? (output as { findings: Finding[] }).findings
        : [];
      const summary =
        typeof (output as { summary?: string })?.summary === "string"
          ? (output as { summary: string }).summary
          : ok
            ? "Completed."
            : "The tool returned an error.";
      const step: TraceStep = {
        tool: name,
        titleEn: TITLES[name]?.en ?? name,
        titleUr: TITLES[name]?.ur ?? name,
        invokedBy: "gemini",
        ok,
        durationMs: Date.now() - started,
        args: call.args ?? {},
        resultSummaryEn: summary,
        resultSummaryUr: summary,
        findingIds: findings.map((finding) => finding.id),
        detail: output,
      };
      trace.push(step);
      args.onStep(step);
      responseParts.push({
        functionResponse: {
          name,
          id: call.id,
          response: { output: JSON.parse(JSON.stringify(output ?? {})) as Record<string, unknown> },
        },
      });
    }
    contents.push({ role: "user", parts: responseParts });
    if (file && prose && CHECKS.every((name) => called.has(name))) break;
  }

  if (!file) {
    throw new Error("Gemini did not return a file the tools could read.");
  }

  for (const name of CHECKS) {
    if (called.has(name)) continue;
    const started = Date.now();
    const output = runCheck(name);
    const findings = (output as { findings?: Finding[] }).findings ?? [];
    const step: TraceStep = {
      tool: name,
      titleEn: TITLES[name].en,
      titleUr: TITLES[name].ur,
      invokedBy: "runtime",
      ok: true,
      durationMs: Math.max(1, Date.now() - started),
      args: { source: "extracted file", note: "The model did not call this tool, so the runtime ran it." },
      resultSummaryEn: (output as { summary?: string }).summary ?? "Completed.",
      resultSummaryUr: (output as { summary?: string }).summary ?? "مکمل۔",
      findingIds: findings.map((finding) => finding.id),
      detail: output,
    };
    trace.push(step);
    args.onStep(step);
  }

  const bundle = tools ?? emptyBundle(file, args.asOf);
  bundle.findings = rebuildFindings(bundle);
  return { file, tools: bundle, trace, prose };
}

export { safeError };
