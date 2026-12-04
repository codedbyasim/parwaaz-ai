export const DESTINATIONS = [
  "uk-student",
  "uk-visitor",
  "schengen",
  "canada",
  "usa",
  "australia",
  "uae-gulf",
  "other",
] as const;

export type Destination = (typeof DESTINATIONS)[number];

export type DocSource =
  | "application"
  | "bank_statement"
  | "cnic"
  | "noc"
  | "tax"
  | "refusal"
  | "itinerary";

export type Severity = "critical" | "major" | "minor" | "info";

export interface Identity {
  source: DocSource;
  name: string;
  fatherName?: string;
  cnic?: string;
  passport?: string;
}

export interface Transaction {
  date: string;
  description: string;
  direction: "credit" | "debit";
  amountPkr: number;
  balanceAfterPkr: number;
}

export interface BankStatement {
  bankName: string;
  accountMasked: string;
  periodStart: string;
  periodEnd: string;
  openingBalancePkr: number;
  closingBalancePkr: number;
  transactions: Transaction[];
}

export interface VisaFile {
  id: string;
  fictional: boolean;
  applicantName: string;
  fatherName?: string;
  destination: Destination;
  destinationDetail: string;
  purpose: string;
  institution?: string;
  course?: string;
  courseStart?: string;
  studyLocation?: "london" | "outside-london";
  durationDays?: number;
  tuitionTotalGbp?: number;
  tuitionPaidGbp?: number;
  accommodation?: "hotel" | "host" | "none";
  insuranceInFile: boolean;
  statesNoPreviousRefusal?: boolean;
  fx: {
    pkrPerGbp: number;
    pkrPerEur: number;
    pkrPerCad?: number;
    pkrPerUsd?: number;
    pkrPerAud?: number;
    pkrPerAed?: number;
    asOf: string;
    note: string;
  };
  identities: Identity[];
  bank?: BankStatement;
  tax?: {
    taxYear: string;
    declaredAnnualIncomePkr: number;
    ntn?: string;
  };
  noc?: {
    employer: string;
    role: string;
    statedMonthlySalaryPkr?: number;
    leaveFrom?: string;
    leaveTo?: string;
  };
  refusal?: {
    date: string;
    authority: string;
    route: string;
    quotedClauses: string[];
    excerpt: string;
  };
}

export interface Finding {
  id: string;
  tool: string;
  severity: Severity;
  titleEn: string;
  titleUr: string;
  detailEn: string;
  detailUr: string;
  fixEn: string;
  fixUr: string;
  evidence?: string;
}

export interface TraceStep {
  tool: string;
  titleEn: string;
  titleUr: string;
  invokedBy: "gemini" | "runtime" | "demo-fixture";
  ok: boolean;
  durationMs: number;
  args: unknown;
  resultSummaryEn: string;
  resultSummaryUr: string;
  findingIds: string[];
  detail?: unknown;
}

export interface StoredDocument {
  name: string;
  mime: string;
  sha256: string;
  bytes: number;
  storage: "vercel" | "local" | "memory" | "fixture";
}

export type ScoreBand = "not-ready" | "needs-work" | "nearly-ready" | "ready";

export interface ChecklistItem {
  id: string;
  en: string;
  ur: string;
}

export interface ModelCall {
  agent: "planner" | "reader" | "risk" | "rules" | "advisor";
  model: string;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  latencyMs: number;
  ok: boolean;
  note: string;
}

export interface GroundingInfo {
  status: "live" | "refused" | "curated" | "skipped";
  noteEn: string;
  noteUr: string;
  sources: { title: string; url: string; asOf: string }[];
}

export interface ValueEstimate {
  feeLowPkr: number;
  feeHighPkr: number;
  daysLow: number;
  daysHigh: number;
  minutesHere: number;
  noteEn: string;
  noteUr: string;
}

export interface AuditPayload {
  id: string;
  createdAt: string;
  asOf: string;
  mode: "live" | "demo";
  engine: "gemini" | "demo-runtime";
  visibility: "public" | "private";
  demoNoteEn?: string;
  demoNoteUr?: string;
  file: VisaFile;
  score: number;
  band: ScoreBand;
  summaryEn: string;
  summaryUr: string;
  coverLetter: string;
  findings: Finding[];
  checklist: ChecklistItem[];
  trace: TraceStep[];
  documents: StoredDocument[];
  funds: FundsView | null;
  parking: ParkingView | null;
  consistency: ConsistencyView | null;
  usage: ModelCall[];
  grounding: GroundingInfo;
  estimate: ValueEstimate;
}

export interface FundsView {
  ruleEn: string;
  ruleUr: string;
  currency: "GBP" | "EUR" | "CAD" | "USD" | "AUD" | "AED";
  required: number;
  living: number;
  tuitionOutstanding: number;
  seasonedForeign: number;
  closingForeign: number;
  shortfallForeign: number;
  seasonedPkr: number;
  closingPkr: number;
  fx: number;
  fxLabel: string;
  statementAgeDays: number;
  partial: boolean;
}

export interface ParkingView {
  closingBalancePkr: number;
  seasonedMinPkr: number;
  windowStart: string;
  windowEnd: string;
  typicalMonthlyCreditPkr: number;
  largeDeposits: {
    date: string;
    amountPkr: number;
    description: string;
    daysBeforeEnd: number;
    insideWindow: boolean;
  }[];
}

export interface ConsistencyView {
  pairs: {
    field: string;
    left: string;
    right: string;
    leftSource: string;
    rightSource: string;
    distance: number;
    similarity: number;
    exact: boolean;
  }[];
}

export interface AuditSummary {
  id: string;
  createdAt: string;
  applicantName: string;
  score: number;
  destination: string;
  mode: "live" | "demo";
  engine: "gemini" | "demo-runtime";
}

export interface HealthStatus {
  gemini: "api-key" | "vertex-express" | "vertex" | "missing";
  model: string;
  tts: "credentials" | "api-key" | "missing";
  database: "postgres" | "sqlite" | "unavailable";
  blob: "vercel" | "memory" | "local" | "not-stored";
}

export const WEIGHT: Record<Severity, number> = {
  critical: 22,
  major: 10,
  minor: 4,
  info: 0,
};

export function scoreFrom(findings: Finding[]): number {
  const seen = new Set<string>();
  let deduct = 0;
  for (const finding of findings) {
    if (seen.has(finding.id)) continue;
    seen.add(finding.id);
    deduct += WEIGHT[finding.severity];
  }
  return Math.max(0, Math.min(100, 100 - deduct));
}

export function bandOf(score: number): ScoreBand {
  if (score >= 85) return "ready";
  if (score >= 70) return "nearly-ready";
  if (score >= 40) return "needs-work";
  return "not-ready";
}

export function normalizeDateISO(value: unknown): string {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  if (!trimmed) return "";

  const makeValidIso = (year: number, month: number, day: number): string => {
    if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return "";
    if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) return "";
    const date = new Date(Date.UTC(year, month - 1, day));
    if (
      date.getUTCFullYear() !== year ||
      date.getUTCMonth() !== month - 1 ||
      date.getUTCDate() !== day
    ) {
      return "";
    }
    return date.toISOString().slice(0, 10);
  };

  const isoMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T\s].*)?$/);
  if (isoMatch) {
    return makeValidIso(Number(isoMatch[1]), Number(isoMatch[2]), Number(isoMatch[3]));
  }

  const dmyMatch = trimmed.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (dmyMatch) {
    return makeValidIso(Number(dmyMatch[3]), Number(dmyMatch[2]), Number(dmyMatch[1]));
  }

  if (/[a-zA-Z]/.test(trimmed)) {
    const hasZone = /(?:Z|[+-]\d{2}:?\d{2}|GMT|UTC)$/i.test(trimmed);
    const parsed = new Date(hasZone ? trimmed : `${trimmed} UTC`);
    if (!Number.isNaN(parsed.getTime())) {
      const year = parsed.getUTCFullYear();
      if (year >= 1900 && year <= 2100) {
        return parsed.toISOString().slice(0, 10);
      }
    }
  }

  return "";
}

export function parseISODate(value: string): Date {
  const iso = normalizeDateISO(value);
  if (!iso) return new Date(Number.NaN);
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

export function daysBetween(start: string, end: string): number {
  const startMs = parseISODate(start).getTime();
  const endMs = parseISODate(end).getTime();
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) return 0;
  return Math.round((endMs - startMs) / 86_400_000);
}

export function addDays(value: string, days: number): string {
  const date = parseISODate(value);
  if (Number.isNaN(date.getTime()) || !Number.isFinite(days)) return value;
  date.setUTCDate(date.getUTCDate() + days);
  return Number.isNaN(date.getTime()) ? value : date.toISOString().slice(0, 10);
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Keep English words, dates and amounts in order inside an Urdu sentence. */
export function isolateLatin(text: string): string {
  return text.replace(
    /[A-Za-z0-9£€(][A-Za-z0-9£€,.'’:%+\-/()]*(?:[ ]+[A-Za-z0-9£€(][A-Za-z0-9£€,.'’:%+\-/()]*)*/g,
    (match) => `\u2066${match}\u2069`,
  );
}

export function formatLong(value: string): string {
  const date = parseISODate(value);
  if (Number.isNaN(date.getTime())) return value || "unknown date";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function formatPkr(value: number): string {
  return `PKR ${Math.round(value).toLocaleString("en-GB")}`;
}

export function formatMoney(currency: FundsView["currency"], value: number): string {
  const symbols: Record<FundsView["currency"], string> = {
    GBP: "£",
    EUR: "€",
    CAD: "CA$",
    USD: "US$",
    AUD: "A$",
    AED: "AED ",
  };
  return `${symbols[currency]}${Math.round(value).toLocaleString("en-GB")}`;
}

export function destinationName(destination: Destination, lang: "en" | "ur"): string {
  const names: Record<Destination, { en: string; ur: string }> = {
    "uk-student": { en: "UK Student visa", ur: "برطانیہ کا طالب علم ویزا" },
    "uk-visitor": { en: "UK Visitor visa", ur: "برطانیہ کا وزیٹر ویزا" },
    schengen: { en: "Schengen / Europe visa", ur: "شینگن / یورپ ویزا" },
    canada: { en: "Canada visa", ur: "کینیڈا ویزا" },
    usa: { en: "USA visa", ur: "امریکہ ویزا" },
    australia: { en: "Australia visa", ur: "آسٹریلیا ویزا" },
    "uae-gulf": { en: "UAE / Gulf visa", ur: "یو اے ای / خلیج ویزا" },
    other: { en: "Other country visa", ur: "دیگر ملک کا ویزا" },
  };
  return names[destination]?.[lang] ?? destination;
}

export function passportOf(file: VisaFile): string {
  return (
    file.identities.find((identity) => identity.passport)?.passport ??
    "not on the file"
  );
}
