import {
  bandOf,
  destinationName,
  formatLong,
  formatMoney,
  formatPkr,
  passportOf,
  scoreFrom,
  type AuditPayload,
  type ChecklistItem,
  type Finding,
  type GroundingInfo,
  type ModelCall,
  type StoredDocument,
  type TraceStep,
  type ValueEstimate,
  type VisaFile,
} from "@/lib/domain";
import type { ToolBundle } from "@/lib/tools";

const ORDINALS_UR = ["پہلا", "دوسرا", "تیسرا", "چوتھا", "پانچواں", "چھٹا"];

function problems(findings: Finding[]): Finding[] {
  return findings.filter((finding) => finding.severity !== "info");
}

export function englishSummary(file: VisaFile, score: number, findings: Finding[]): string {
  const band = bandOf(score).replace("-", " ");
  const issues = problems(findings);
  const lines: string[] = [];
  if (file.fictional) {
    lines.push(`${file.applicantName} is a fictional sample, not a real applicant.`);
  }
  lines.push(
    `File health is ${score} out of 100 (${band}) for ${destinationName(file.destination, "en")}.`,
  );
  if (!issues.length) {
    lines.push(
      "No material issue was found in the text this audit could read. Compare every figure with the original paper before you apply.",
    );
  } else {
    lines.push(
      `${issues.length} issue${issues.length === 1 ? "" : "s"} should be fixed before this file is submitted.`,
    );
    for (const issue of issues.slice(0, 5)) {
      lines.push(`${issue.titleEn}. ${issue.detailEn}`);
    }
    lines.push(`Next steps: ${issues.slice(0, 3).map((issue) => issue.fixEn).join(" ")}`);
  }
  lines.push("This is not legal advice. A caseworker decides the application.");
  return lines.join("\n\n");
}

export function urduSummary(file: VisaFile, score: number, findings: Finding[]): string {
  const issues = problems(findings);
  const lines: string[] = [];
  if (file.fictional) {
    lines.push(`${file.applicantName} ایک فرضی نمونہ ہے۔ یہ حقیقی شخص نہیں۔`);
  } else {
    lines.push(`${file.applicantName}، یہ آپ کی فائل کا جائزہ ہے۔`);
  }
  lines.push(
    `فائل کا اسکور ${score} ہے، سو میں سے۔ یہ ${destinationName(file.destination, "ur")} کے لیے ہے۔`,
  );
  if (!issues.length) {
    lines.push("کوئی بڑا مسئلہ نہیں ملا۔ اصل کاغذات سے تاریخیں اور نام پھر بھی ملا لیں۔");
  } else {
    issues.slice(0, 5).forEach((issue, index) => {
      lines.push(`${ORDINALS_UR[index] ?? "اگلا"} مسئلہ: ${issue.detailUr}`);
    });
    lines.push(`اگلا کام: ${issues.slice(0, 3).map((issue) => issue.fixUr).join(" ")}`);
  }
  lines.push("یہ قانونی مشورہ نہیں۔ فیصلہ سفارت خانے کا ہوتا ہے۔");
  return lines.join("\n");
}

export function coverLetter(file: VisaFile, findings: Finding[], tools: ToolBundle, asOf: string): string {
  const funds = tools.funds.data;
  const lines: string[] = [];
  lines.push(formatLong(asOf));
  lines.push("");
  if (file.destination === "schengen") {
    lines.push("Visa Officer");
    lines.push("Consulate / Schengen Mission");
  } else if (file.destination === "canada") {
    lines.push("Visa Officer");
    lines.push("Immigration, Refugees and Citizenship Canada");
  } else if (file.destination === "usa") {
    lines.push("Consular Officer");
    lines.push("U.S. Embassy");
  } else if (file.destination === "australia") {
    lines.push("Visa Officer");
    lines.push("Department of Home Affairs");
  } else if (file.destination === "uae-gulf") {
    lines.push("Visa Officer");
    lines.push("Visa Section, UAE / Gulf Mission");
  } else if (file.destination === "other") {
    lines.push("Visa Officer");
  } else {
    lines.push("Entry Clearance Officer");
    lines.push("UK Visas and Immigration");
  }
  lines.push("");
  lines.push(
    `Re: ${file.destinationDetail} — ${file.applicantName} — passport ${passportOf(file)}`,
  );
  lines.push("");
  lines.push("Dear Officer,");
  lines.push("");
  if (file.destination === "uk-student") {
    lines.push(
      `I am applying for a Student visa to study ${file.course ?? "my course"} at ${file.institution ?? "my sponsor"}, starting ${file.courseStart ? formatLong(file.courseStart) : "the date on my CAS"}. ${file.noc ? `I work as ${file.noc.role} at ${file.noc.employer}.` : ""} I am writing so the file is easy to read, including anything a previous decision raised.`,
    );
  } else if (file.destination === "schengen") {
    lines.push(
      `I am applying for a short-stay visa. ${file.purpose} I live in Pakistan and I am setting out the funds and the purpose in one place.`,
    );
  } else if (file.destination === "canada") {
    lines.push(
      file.course || file.institution
        ? `I am applying for a Canadian study permit for ${file.course ?? "my course"} at ${file.institution ?? "my institution"}. ${file.purpose} I am setting out my financial documents and supporting records clearly in one place.`
        : `I am applying for a Canadian temporary resident visa. ${file.purpose} I live in Pakistan and I am setting out my ties, purpose, and funds in one place.`,
    );
  } else if (file.destination === "usa") {
    lines.push(
      `I am applying for a U.S. nonimmigrant visa. ${file.purpose} I reside in Pakistan and am enclosing my financial and employment records to document my ties and travel funding.`,
    );
  } else if (file.destination === "australia") {
    lines.push(
      file.course || file.institution
        ? `I am applying for an Australian student visa for ${file.course ?? "my course"} at ${file.institution ?? "my institution"}. ${file.purpose} My financial capacity records are enclosed.`
        : `I am applying for an Australian visitor visa. ${file.purpose} I live in Pakistan and am setting out my itinerary, ties, and seasoned funds in one place.`,
    );
  } else if (file.destination === "uae-gulf") {
    lines.push(
      `I am applying for a UAE / Gulf visit visa. ${file.purpose} I am enclosing my identity, travel, and bank records to document the funding for my stay.`,
    );
  } else if (file.destination === "other") {
    lines.push(
      `I am applying for a visa for ${file.destinationDetail}. The purpose is: ${file.purpose} I am enclosing my identity and financial records for your review.`,
    );
  } else {
    lines.push(
      `I am applying for ${file.destinationDetail}. The purpose is: ${file.purpose}`,
    );
  }
  lines.push("");

  if (file.refusal) {
    lines.push(
      `I was refused a ${file.refusal.route} application on ${formatLong(file.refusal.date)} by ${file.refusal.authority}. The decision quoted ${file.refusal.quotedClauses.join("; ") || "the paragraphs in the enclosed letter"}. I am enclosing that letter. I am not asking you to ignore it.`,
    );
    lines.push("");
  } else {
    lines.push("I have no refusal letter in this file. If the form asks about previous refusals, I will answer from my own record and not from this draft.");
    lines.push("");
  }

  if (funds && file.bank) {
    const unit = funds.currency;
    if (funds.partial && funds.required === 0) {
      lines.push(
        `My statement runs from ${formatLong(file.bank.periodStart)} to ${formatLong(file.bank.periodEnd)}. The closing balance is ${formatPkr(file.bank.closingBalancePkr)}, about ${formatMoney(unit, funds.closingForeign)} at an illustrative rate of ${funds.fxLabel}. The lowest balance in the 28-day window is ${formatPkr(funds.seasonedPkr)}, about ${formatMoney(unit, funds.seasonedForeign)}. I will confirm the trip duration and applicable financial requirement on the day I apply.`,
      );
    } else {
      lines.push(
        `On the rules this draft is using, the amount to show is ${formatMoney(unit, funds.required)}. ${funds.ruleEn} My statement runs from ${formatLong(file.bank.periodStart)} to ${formatLong(file.bank.periodEnd)}. The closing balance is ${formatPkr(file.bank.closingBalancePkr)}, about ${formatMoney(unit, funds.closingForeign)} at an illustrative rate of ${funds.fxLabel}. The lowest balance in the 28-day window is ${formatPkr(funds.seasonedPkr)}, about ${formatMoney(unit, funds.seasonedForeign)}.`,
      );
      if (funds.shortfallForeign > 0) {
        lines.push(
          `That seasoned balance is short by about ${formatMoney(unit, funds.shortfallForeign)}. I will not ask you to treat the closing balance as if it had been held for 28 days. I will apply when the required amount has been in the account for 28 consecutive days, or when a receipt has reduced what I still owe.`,
        );
      } else {
        lines.push(
          "The lowest balance in the window covers the reference amount I have used here. I will confirm the exchange rate on the day I apply.",
        );
      }
    }
    lines.push("");
  }

  const nameIssue = findings.find((finding) => finding.id === "name-mismatch" || finding.id === "cnic-mismatch");
  if (nameIssue) {
    lines.push(
      "One document in the file does not match my identity card. I will have it reissued so the name and the identity number are copied from the card. I will not alter a digit by hand.",
    );
    lines.push("");
  }

  if (findings.some((finding) => finding.id === "insurance-missing")) {
    lines.push(
      "I will attach travel medical insurance that covers the exact dates of the trip, including repatriation, before I submit.",
    );
    lines.push("");
  }

  lines.push(
    "The enclosed papers are the ones I am relying on. I understand that you decide the application, and that a draft letter is not evidence.",
  );
  lines.push("");
  lines.push("Yours faithfully,");
  lines.push(file.applicantName);
  return lines.join("\n");
}

function checklist(findings: Finding[]): ChecklistItem[] {
  const items: ChecklistItem[] = problems(findings).map((finding) => ({
    id: finding.id,
    en: finding.fixEn,
    ur: finding.fixUr,
  }));
  items.push(
    {
      id: "read-originals",
      en: "Read every figure in this audit against the original document. The agent can misread a scan.",
      ur: "اس جائزے کا ہر عدد اصل دستاویز سے ملا لیں۔ سکین غلط پڑھی جا سکتی ہے۔",
    },
    {
      id: "translations",
      en: "If a document is not in English, add a translation and the translator's name and date.",
      ur: "اگر دستاویز انگریزی میں نہیں تو ترجمہ لگائیں، مترجم کا نام اور تاریخ کے ساتھ۔",
    },
    {
      id: "fresh-statement",
      en: "Apply only while the statement is less than 31 days old.",
      ur: "درخواست اس وقت دیں جب اسٹیٹمنٹ اکتیس دن سے کم پرانی ہو۔",
    },
  );
  return items;
}

function acceptEnglish(text: string | undefined, file: VisaFile, findings: Finding[]): string | null {
  if (!text || text.trim().length < 80) return null;
  const critical = findings.some((finding) => finding.severity === "critical");
  if (critical && /no (major |material )?issues|file is strong|ready to (submit|file)|fully meet the (financial|maintenance)/i.test(text)) {
    return null;
  }
  if (file.fictional && !/fictional|sample/i.test(text)) {
    return `${file.applicantName} is a fictional sample.\n\n${text.trim()}`;
  }
  return text.trim();
}

function acceptUrdu(text: string | undefined, findings: Finding[] = []): string | null {
  if (!text || text.trim().length < 40) return null;
  if (!/[\u0600-\u06FF]/.test(text)) return null;
  const hasSerious = findings.some((finding) => finding.severity === "critical" || finding.severity === "major");
  if (hasSerious && /(کوئی\s*(بڑا\s*)?مسئلہ\s*نہیں|فائل\s*(مکمل\s*)?تیار\s*ہے|سب\s*ٹھیک\s*ہے)/u.test(text)) {
    return null;
  }
  return text.trim();
}

function acceptLetter(text: string | undefined, file: VisaFile, tools: ToolBundle): string | null {
  if (!text || text.trim().length < 400) return null;
  if (!text.includes(file.applicantName)) return null;
  const short = (tools.funds.data?.shortfallForeign ?? 0) > 0;
  if (short && /fully meet|requirements are met|sufficient funds are held|I have enough/i.test(text)) {
    return null;
  }
  return text.trim();
}

export function buildAudit(args: {
  id: string;
  createdAt: string;
  asOf: string;
  file: VisaFile;
  tools: ToolBundle;
  trace: TraceStep[];
  mode: "live" | "demo";
  engine: "gemini" | "demo-runtime";
  demoNoteEn?: string;
  demoNoteUr?: string;
  documents: StoredDocument[];
  prose?: { summaryEn?: string; summaryUr?: string; coverLetter?: string };
  usage?: ModelCall[];
  grounding?: GroundingInfo;
  estimate?: ValueEstimate;
  visibility?: "public" | "private";
}): AuditPayload {
  const rank: Record<Finding["severity"], number> = { critical: 0, major: 1, minor: 2, info: 3 };
  const findings = [...args.tools.findings].sort((a, b) => rank[a.severity] - rank[b.severity]);
  const score = scoreFrom(findings);
  return {
    id: args.id,
    createdAt: args.createdAt,
    asOf: args.asOf,
    mode: args.mode,
    engine: args.engine,
    demoNoteEn: args.demoNoteEn,
    demoNoteUr: args.demoNoteUr,
    file: args.file,
    score,
    band: bandOf(score),
    summaryEn:
      acceptEnglish(args.prose?.summaryEn, args.file, args.tools.findings) ??
      englishSummary(args.file, score, args.tools.findings),
    summaryUr:
      acceptUrdu(args.prose?.summaryUr, args.tools.findings) ?? urduSummary(args.file, score, args.tools.findings),
    coverLetter:
      acceptLetter(args.prose?.coverLetter, args.file, args.tools) ??
      coverLetter(args.file, args.tools.findings, args.tools, args.asOf),
    findings,
    checklist: checklist(findings),
    trace: args.trace,
    documents: args.documents,
    funds: args.tools.funds.data,
    parking: args.tools.parking.data,
    consistency: args.tools.consistency.data,
    usage: args.usage ?? [],
    grounding: args.grounding ?? {
      status: "skipped",
      noteEn: "No live rules check was run.",
      noteUr: "قواعد کی براہ راست جانچ نہیں ہوئی۔",
      sources: [],
    },
    estimate: args.estimate ?? {
      feeLowPkr: 15000,
      feeHighPkr: 50000,
      daysLow: 3,
      daysHigh: 10,
      minutesHere: 5,
      noteEn:
        "Estimate of a typical Pakistani visa-consultant file review in 2026, not a quotation. This desk does not replace a licensed adviser.",
      noteUr: "یہ 2026 کی عام کنسلٹنٹ فیس کا اندازہ ہے، قیمت نہیں۔ یہ جائزہ مشیر کی جگہ نہیں۔",
    },
    visibility: args.visibility ?? (args.mode === "demo" ? "public" : "private"),
  };
}

export function traceFromTools(
  tools: ToolBundle,
  invokedBy: TraceStep["invokedBy"],
  durations?: Partial<Record<string, number>>,
): TraceStep[] {
  const steps: { key: string; output: { summaryEn: string; summaryUr: string; findings: Finding[]; data: unknown } }[] = [
    { key: "detect_money_parking", output: tools.parking },
    { key: "check_funds_against_subsistence", output: tools.funds },
    { key: "check_cross_document_consistency", output: tools.consistency },
    { key: "map_refusal_clauses", output: tools.refusal },
  ];
  const titles: Record<string, { en: string; ur: string }> = {
    detect_money_parking: {
      en: "Balance and lump-sum check",
      ur: "بیلنس اور اچانک بڑی رقم",
    },
    check_funds_against_subsistence: {
      en: "Funds against the subsistence rule",
      ur: "رقم بمقابلہ مطلوبہ اخراجات",
    },
    check_cross_document_consistency: {
      en: "Name and number consistency",
      ur: "نام اور نمبر کی مطابقت",
    },
    map_refusal_clauses: {
      en: "Refusal clause mapping",
      ur: "انکار کی شق",
    },
  };
  return steps.map((step) => ({
    tool: step.key,
    titleEn: titles[step.key].en,
    titleUr: titles[step.key].ur,
    invokedBy,
    ok: true,
    durationMs: durations?.[step.key] ?? 1,
    args: { source: "extracted file" },
    resultSummaryEn: step.output.summaryEn,
    resultSummaryUr: step.output.summaryUr,
    findingIds: step.output.findings.map((finding) => finding.id),
    detail: step.output.data,
  }));
}
