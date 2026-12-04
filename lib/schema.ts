import { z } from "zod";
import { DESTINATIONS, normalizeDateISO, type VisaFile } from "@/lib/domain";
import { FX_NOTE } from "@/lib/rules";

const optionalNumber = z.preprocess((value) => {
  if (value === "" || value === null || value === undefined) return undefined;
  return value;
}, z.coerce.number().optional());

const boolish = z.preprocess((value) => {
  if (value === "false" || value === "no" || value === "0") return false;
  if (value === "true" || value === "yes" || value === "1") return true;
  return value;
}, z.boolean());

const transactionSchema = z.object({
  date: z.string(),
  description: z.string(),
  direction: z.enum(["credit", "debit"]),
  amountPkr: z.coerce.number(),
  balanceAfterPkr: z.coerce.number(),
});

const identitySchema = z.object({
  source: z.enum([
    "application",
    "bank_statement",
    "cnic",
    "noc",
    "tax",
    "refusal",
    "itinerary",
  ]),
  name: z.string(),
  fatherName: z.string().optional(),
  cnic: z.string().optional(),
  passport: z.string().optional(),
});

export const visaFileSchema = z
  .object({
    id: z.string().optional(),
    fictional: z.coerce.boolean().optional(),
    applicantName: z.string().min(1),
    fatherName: z.string().optional(),
    destination: z.enum([...DESTINATIONS]),
    destinationDetail: z.string().default(""),
    purpose: z.string().default(""),
    institution: z.string().optional(),
    course: z.string().optional(),
    courseStart: z.string().optional(),
    studyLocation: z.enum(["london", "outside-london"]).optional(),
    durationDays: optionalNumber,
    tuitionTotalGbp: optionalNumber,
    tuitionPaidGbp: optionalNumber,
    accommodation: z.enum(["hotel", "host", "none"]).optional(),
    insuranceInFile: boolish.optional(),
    statesNoPreviousRefusal: boolish.optional(),
    fx: z
      .object({
        pkrPerGbp: z.coerce.number(),
        pkrPerEur: z.coerce.number(),
        pkrPerCad: optionalNumber,
        pkrPerUsd: optionalNumber,
        pkrPerAud: optionalNumber,
        pkrPerAed: optionalNumber,
        asOf: z.string(),
        note: z.string().optional(),
      })
      .optional(),
    identities: z.array(identitySchema).default([]),
    bank: z
      .object({
        bankName: z.string(),
        accountMasked: z.string(),
        periodStart: z.string(),
        periodEnd: z.string(),
        openingBalancePkr: z.coerce.number(),
        closingBalancePkr: z.coerce.number(),
        transactions: z.array(transactionSchema),
      })
      .optional(),
    tax: z
      .object({
        taxYear: z.string(),
        declaredAnnualIncomePkr: z.coerce.number(),
        ntn: z.string().optional(),
      })
      .optional(),
    noc: z
      .object({
        employer: z.string(),
        role: z.string(),
        statedMonthlySalaryPkr: optionalNumber,
        leaveFrom: z.string().optional(),
        leaveTo: z.string().optional(),
      })
      .optional(),
    refusal: z
      .object({
        date: z.string(),
        authority: z.string(),
        route: z.string(),
        quotedClauses: z.array(z.string()).default([]),
        excerpt: z.string().default(""),
      })
      .optional(),
  })
  .transform((value): VisaFile => ({
    id: value.id || "upload",
    fictional: value.fictional ?? false,
    applicantName: value.applicantName,
    fatherName: value.fatherName,
    destination: value.destination,
    destinationDetail: value.destinationDetail || value.destination,
    purpose: value.purpose || value.destinationDetail || value.destination,
    institution: value.institution,
    course: value.course,
    courseStart: value.courseStart,
    studyLocation: value.studyLocation,
    durationDays: value.durationDays,
    tuitionTotalGbp: value.tuitionTotalGbp,
    tuitionPaidGbp: value.tuitionPaidGbp,
    accommodation: value.accommodation,
    insuranceInFile: value.insuranceInFile ?? false,
    statesNoPreviousRefusal: value.statesNoPreviousRefusal ?? false,
    fx: {
      pkrPerGbp: value.fx?.pkrPerGbp ?? 372,
      pkrPerEur: value.fx?.pkrPerEur ?? 310,
      pkrPerCad: value.fx?.pkrPerCad ?? 205,
      pkrPerUsd: value.fx?.pkrPerUsd ?? 280,
      pkrPerAud: value.fx?.pkrPerAud ?? 185,
      pkrPerAed: value.fx?.pkrPerAed ?? 76,
      asOf: value.fx?.asOf ?? "2026-12-01",
      note: value.fx?.note ?? FX_NOTE,
    },
    identities: value.identities,
    bank: value.bank,
    tax: value.tax,
    noc: value.noc,
    refusal: value.refusal,
  }));

const SOURCE_VALUES = ["application", "bank_statement", "cnic", "noc", "tax", "refusal", "itinerary"] as const;

export function canonicalSource(value: unknown): (typeof SOURCE_VALUES)[number] | null {
  const text = String(value ?? "")
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!text) return null;
  if (SOURCE_VALUES.includes(text.replace(/ /g, "_") as (typeof SOURCE_VALUES)[number])) {
    return text.replace(/ /g, "_") as (typeof SOURCE_VALUES)[number];
  }
  if (/cnic|identity card|national id|nicop/.test(text)) return "cnic";
  if (/bank|statement of account|account statement/.test(text)) return "bank_statement";
  if (/\bnoc\b|no objection|employer letter/.test(text)) return "noc";
  if (/refus/.test(text)) return "refusal";
  if (/itinerary|travel plan|visit plan/.test(text)) return "itinerary";
  if (/tax|ntn/.test(text)) return "tax";
  if (/application|visa form/.test(text)) return "application";
  return null;
}

export function normalizeReaderPayload(value: unknown): unknown {
  if (!value || typeof value !== "object" || Array.isArray(value)) return value;
  const record = { ...(value as Record<string, unknown>) };
  if (record.courseStart !== undefined) {
    const normalized = normalizeDateISO(record.courseStart);
    record.courseStart = normalized || undefined;
  }
  if (record.fx && typeof record.fx === "object" && !Array.isArray(record.fx)) {
    const fx = { ...(record.fx as Record<string, unknown>) };
    fx.asOf = normalizeDateISO(fx.asOf) || "2026-12-01";
    record.fx = fx;
  }
  if (Array.isArray(record.identities)) {
    record.identities = record.identities.flatMap((item) => {
      if (!item || typeof item !== "object") return [];
      const row = { ...(item as Record<string, unknown>) };
      const source = canonicalSource(row.source);
      if (!source) return [];
      row.source = source;
      return [row];
    });
  }
  if (record.bank && typeof record.bank === "object" && !Array.isArray(record.bank)) {
    const bank = { ...(record.bank as Record<string, unknown>) };
    bank.periodStart = normalizeDateISO(bank.periodStart);
    bank.periodEnd = normalizeDateISO(bank.periodEnd);
    if (Array.isArray(bank.transactions)) {
      bank.transactions = bank.transactions.map((item) => {
        if (!item || typeof item !== "object") return item;
        const row = { ...(item as Record<string, unknown>) };
        row.date = normalizeDateISO(row.date);
        const direction = String(row.direction ?? "").toLowerCase();
        if (direction.startsWith("cr") || direction === "in") row.direction = "credit";
        if (direction.startsWith("dr") || direction === "out" || direction === "withdrawal") row.direction = "debit";
        return row;
      });
    }
    record.bank = bank;
  }
  if (record.noc && typeof record.noc === "object" && !Array.isArray(record.noc)) {
    const noc = { ...(record.noc as Record<string, unknown>) };
    if (noc.leaveFrom !== undefined) {
      const normalized = normalizeDateISO(noc.leaveFrom);
      noc.leaveFrom = normalized || undefined;
    }
    if (noc.leaveTo !== undefined) {
      const normalized = normalizeDateISO(noc.leaveTo);
      noc.leaveTo = normalized || undefined;
    }
    record.noc = noc;
  }
  if (record.refusal && typeof record.refusal === "object" && !Array.isArray(record.refusal)) {
    const refusal = { ...(record.refusal as Record<string, unknown>) };
    refusal.date = normalizeDateISO(refusal.date);
    refusal.authority = refusal.authority || "UK Visas and Immigration";
    refusal.route = refusal.route || "Visitor";
    refusal.excerpt = refusal.excerpt ?? "";
    if (!Array.isArray(refusal.quotedClauses)) refusal.quotedClauses = [];
    record.refusal = refusal;
  }
  return record;
}

export function parseReaderJson(raw: string | undefined): VisaFile | null {
  if (!raw) return null;
  try {
    const result = visaFileSchema.safeParse(normalizeReaderPayload(JSON.parse(raw) as unknown));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}
