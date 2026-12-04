import { z } from "zod";
import type { VisaFile } from "@/lib/domain";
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
    destination: z.enum(["uk-student", "uk-visitor", "schengen"]),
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
    fx: z
      .object({
        pkrPerGbp: z.coerce.number(),
        pkrPerEur: z.coerce.number(),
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
    fx: {
      pkrPerGbp: value.fx?.pkrPerGbp ?? 372,
      pkrPerEur: value.fx?.pkrPerEur ?? 310,
      asOf: value.fx?.asOf ?? "2026-12-01",
      note: value.fx?.note ?? FX_NOTE,
    },
    identities: value.identities,
    bank: value.bank,
    tax: value.tax,
    noc: value.noc,
    refusal: value.refusal,
  }));
