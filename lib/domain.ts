export type Destination = "uk-student" | "uk-visitor" | "schengen";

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
  currency: "GBP" | "EUR";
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

export function parseISODate(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(Date.UTC(year, (month ?? 1) - 1, day ?? 1));
}

export function daysBetween(start: string, end: string): number {
  return Math.round(
    (parseISODate(end).getTime() - parseISODate(start).getTime()) / 86_400_000,
  );
}

export function addDays(value: string, days: number): string {
  const date = parseISODate(value);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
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
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(parseISODate(value));
}

export function formatPkr(value: number): string {
  return `PKR ${Math.round(value).toLocaleString("en-GB")}`;
}

export function formatMoney(currency: "GBP" | "EUR", value: number): string {
  const symbol = currency === "GBP" ? "£" : "€";
  return `${symbol}${Math.round(value).toLocaleString("en-GB")}`;
}

export function destinationName(destination: Destination, lang: "en" | "ur"): string {
  const names = {
    "uk-student": { en: "UK Student visa", ur: "برطانیہ کی طالب علم ویزا" },
    "uk-visitor": { en: "UK Visitor visa", ur: "برطانیہ کی وزیٹر ویزا" },
    schengen: { en: "Schengen short-stay visa", ur: "شینگن مختصر قیام ویزا" },
  } as const;
  return names[destination][lang];
}

export function passportOf(file: VisaFile): string {
  return (
    file.identities.find((identity) => identity.passport)?.passport ??
    "not on the file"
  );
}
