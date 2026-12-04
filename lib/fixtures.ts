import type { Transaction, VisaFile } from "@/lib/domain";
import { FX_NOTE } from "@/lib/rules";

interface Row {
  date: string;
  direction: "credit" | "debit";
  amountPkr: number;
  description: string;
}

function withBalances(opening: number, rows: Row[]): {
  transactions: Transaction[];
  closing: number;
} {
  let balance = opening;
  const transactions = rows.map((row) => {
    balance =
      row.direction === "credit" ? balance + row.amountPkr : balance - row.amountPkr;
    return { ...row, balanceAfterPkr: balance };
  });
  return { transactions, closing: balance };
}

const fx = {
  pkrPerGbp: 372,
  pkrPerEur: 310,
  asOf: "2026-12-01",
  note: FX_NOTE,
};

export function fatimaFile(): VisaFile {
  const opening = 1_120_000;
  const { transactions, closing } = withBalances(opening, [
    { date: "2026-06-01", direction: "credit", amountPkr: 145_000, description: "Salary PakTech Solutions" },
    { date: "2026-06-03", direction: "debit", amountPkr: 55_000, description: "Rent transfer" },
    { date: "2026-06-15", direction: "debit", amountPkr: 38_000, description: "Household expenses" },
    { date: "2026-07-01", direction: "credit", amountPkr: 145_000, description: "Salary PakTech Solutions" },
    { date: "2026-07-03", direction: "debit", amountPkr: 55_000, description: "Rent transfer" },
    { date: "2026-07-16", direction: "debit", amountPkr: 41_000, description: "Household expenses" },
    { date: "2026-08-01", direction: "credit", amountPkr: 145_000, description: "Salary PakTech Solutions" },
    { date: "2026-08-03", direction: "debit", amountPkr: 55_000, description: "Rent transfer" },
    { date: "2026-08-14", direction: "debit", amountPkr: 36_000, description: "Household expenses" },
    { date: "2026-09-01", direction: "credit", amountPkr: 145_000, description: "Salary PakTech Solutions" },
    { date: "2026-09-03", direction: "debit", amountPkr: 55_000, description: "Rent transfer" },
    { date: "2026-09-18", direction: "debit", amountPkr: 47_000, description: "Household expenses" },
    { date: "2026-10-01", direction: "credit", amountPkr: 145_000, description: "Salary PakTech Solutions" },
    { date: "2026-10-03", direction: "debit", amountPkr: 55_000, description: "Rent transfer" },
    { date: "2026-10-12", direction: "debit", amountPkr: 62_000, description: "Family travel" },
    { date: "2026-11-01", direction: "credit", amountPkr: 145_000, description: "Salary PakTech Solutions" },
    { date: "2026-11-03", direction: "debit", amountPkr: 55_000, description: "Rent transfer" },
    { date: "2026-11-10", direction: "debit", amountPkr: 33_000, description: "Household expenses" },
    { date: "2026-11-21", direction: "credit", amountPkr: 3_200_000, description: "Cash deposit counter Gulberg" },
  ]);

  return {
    id: "fatima",
    fictional: true,
    applicantName: "Fatima Noor",
    fatherName: "Tariq Mehmood",
    destination: "uk-student",
    destinationDetail: "United Kingdom, Student visa",
    purpose: "MSc Data Science at the University of Bristol",
    institution: "University of Bristol",
    course: "MSc Data Science",
    courseStart: "2027-09-21",
    studyLocation: "outside-london",
    durationDays: 365,
    tuitionTotalGbp: 22_000,
    tuitionPaidGbp: 12_000,
    accommodation: "none",
    insuranceInFile: false,
    fx,
    identities: [
      { source: "cnic", name: "Fatima Noor", fatherName: "Tariq Mehmood", cnic: "35202-8456712-6" },
      { source: "bank_statement", name: "Fatima Noor", cnic: "35202-8456712-6", passport: "AB1843921" },
      { source: "tax", name: "Fatima Noor", cnic: "35202-8456712-6" },
      { source: "noc", name: "Fatima Noureen", fatherName: "Tariq Mahmood", cnic: "35202-8456712-8" },
      { source: "refusal", name: "Fatima Noor", passport: "AB1843921" },
      { source: "application", name: "Fatima Noor", fatherName: "Tariq Mehmood", cnic: "35202-8456712-6", passport: "AB1843921" },
    ],
    bank: {
      bankName: "Habib Metropolitan Bank",
      accountMasked: "****4412",
      periodStart: "2026-06-01",
      periodEnd: "2026-11-30",
      openingBalancePkr: opening,
      closingBalancePkr: closing,
      transactions,
    },
    tax: {
      taxYear: "2025-26",
      declaredAnnualIncomePkr: 1_740_000,
      ntn: "8456712-3",
    },
    noc: {
      employer: "PakTech Solutions (Pvt) Ltd",
      role: "Software Engineer",
      statedMonthlySalaryPkr: 220_000,
      leaveFrom: "2027-09-01",
      leaveTo: "2028-09-30",
    },
    refusal: {
      date: "2026-08-18",
      authority: "UK Visas and Immigration",
      route: "Visitor",
      quotedClauses: ["Appendix V, paragraph V 4.2 (a) and (c)"],
      excerpt:
        "You applied for a visit visa. I have refused it because I am not satisfied that you are a genuine visitor who will leave the UK at the end of the visit, and I am not satisfied that you have sufficient funds. Appendix V, paragraph V 4.2 (a) and (c).",
    },
  };
}

export function hassanFile(): VisaFile {
  const opening = 820_000;
  const months = ["2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11"];
  const rows: Row[] = [];
  for (const month of months) {
    rows.push(
      { date: `${month}-01`, direction: "credit", amountPkr: 210_000, description: "Salary City Grammar School" },
      { date: `${month}-05`, direction: "debit", amountPkr: 70_000, description: "Rent transfer" },
      { date: `${month}-18`, direction: "debit", amountPkr: 45_000, description: "Household expenses" },
    );
  }
  const { transactions, closing } = withBalances(opening, rows);

  return {
    id: "hassan",
    fictional: true,
    applicantName: "Hassan Raza",
    fatherName: "Imran Raza",
    destination: "schengen",
    destinationDetail: "France, short-stay Schengen visa, tourism",
    purpose: "Holiday in Lyon, 10 to 21 April 2027. Hotel booked. Return ticket booked.",
    studyLocation: undefined,
    durationDays: 12,
    accommodation: "hotel",
    insuranceInFile: false,
    fx,
    identities: [
      { source: "cnic", name: "Hassan Raza", fatherName: "Imran Raza", cnic: "42101-6738291-3" },
      { source: "bank_statement", name: "Hassan Raza", cnic: "42101-6738291-3", passport: "PQ9081723" },
      { source: "tax", name: "Hassan Raza", cnic: "42101-6738291-3" },
      { source: "noc", name: "Hassan Raza", fatherName: "Imran Raza", cnic: "42101-6738291-3" },
      { source: "application", name: "Hassan Raza", fatherName: "Imran Raza", cnic: "42101-6738291-3", passport: "PQ9081723" },
      { source: "itinerary", name: "Hassan Raza", passport: "PQ9081723" },
    ],
    bank: {
      bankName: "Meezan Bank",
      accountMasked: "****2290",
      periodStart: "2026-06-01",
      periodEnd: "2026-11-28",
      openingBalancePkr: opening,
      closingBalancePkr: closing,
      transactions,
    },
    tax: {
      taxYear: "2025-26",
      declaredAnnualIncomePkr: 2_520_000,
      ntn: "6738291-1",
    },
    noc: {
      employer: "City Grammar School",
      role: "Senior Teacher",
      statedMonthlySalaryPkr: 210_000,
      leaveFrom: "2027-04-08",
      leaveTo: "2027-04-24",
    },
  };
}

export function sampleFile(id: string): VisaFile | null {
  if (id === "fatima") return fatimaFile();
  if (id === "hassan") return hassanFile();
  return null;
}
