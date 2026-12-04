import type { DocSource, VisaFile } from "@/lib/domain";

export interface SampleDocument {
  filename: string;
  kind: DocSource;
  lines: string[];
}

const MARKER = "PARWAAZ-SAMPLE-V1";

function yesNo(value: boolean): string {
  return value ? "yes" : "no";
}

function identity(
  file: VisaFile,
  source: DocSource,
): { name: string; fatherName?: string; cnic?: string; passport?: string } {
  return (
    file.identities.find((item) => item.source === source) ?? {
      name: file.applicantName,
      fatherName: file.fatherName,
    }
  );
}

function header(kind: string, person: { name: string; fatherName?: string; cnic?: string; passport?: string }): string[] {
  const lines = [MARKER, `DOCUMENT: ${kind}`, `APPLICANT: ${person.name}`];
  if (person.fatherName) lines.push(`FATHER: ${person.fatherName}`);
  if (person.cnic) lines.push(`CNIC: ${person.cnic}`);
  if (person.passport) lines.push(`PASSPORT: ${person.passport}`);
  lines.push("NOTE: Fictional sample for the Parwaaz demo. Not a real person.");
  return lines;
}

function applicationLines(file: VisaFile): string[] {
  const person = identity(file, "application");
  const lines = [
    ...header("APPLICATION", person),
    `DESTINATION: ${file.destination}`,
    `DESTINATION_DETAIL: ${file.destinationDetail}`,
    `PURPOSE: ${file.purpose}`,
  ];
  if (file.institution) lines.push(`INSTITUTION: ${file.institution}`);
  if (file.course) lines.push(`COURSE: ${file.course}`);
  if (file.courseStart) lines.push(`COURSE_START: ${file.courseStart}`);
  if (file.studyLocation) lines.push(`STUDY_LOCATION: ${file.studyLocation}`);
  if (file.durationDays) lines.push(`DURATION_DAYS: ${file.durationDays}`);
  if (file.tuitionTotalGbp != null) lines.push(`TUITION_TOTAL_GBP: ${file.tuitionTotalGbp}`);
  if (file.tuitionPaidGbp != null) lines.push(`TUITION_PAID_GBP: ${file.tuitionPaidGbp}`);
  if (file.accommodation) lines.push(`ACCOMMODATION: ${file.accommodation}`);
  lines.push(`INSURANCE_IN_FILE: ${yesNo(file.insuranceInFile)}`);
  lines.push(`FX_PKR_PER_GBP: ${file.fx.pkrPerGbp}`);
  lines.push(`FX_PKR_PER_EUR: ${file.fx.pkrPerEur}`);
  lines.push(`FX_AS_OF: ${file.fx.asOf}`);
  return lines;
}

export function sampleDocuments(file: VisaFile): SampleDocument[] {
  const docs: SampleDocument[] = [
    {
      filename: `${file.id}-application.pdf`,
      kind: "application",
      lines: applicationLines(file),
    },
  ];

  if (file.bank) {
    const person = identity(file, "bank_statement");
    const lines = [
      ...header("BANK_STATEMENT", person),
      `BANK: ${file.bank.bankName}`,
      `ACCOUNT: ${file.bank.accountMasked}`,
      `PERIOD_START: ${file.bank.periodStart}`,
      `PERIOD_END: ${file.bank.periodEnd}`,
      `OPENING_BALANCE: ${file.bank.openingBalancePkr}`,
      `CLOSING_BALANCE: ${file.bank.closingBalancePkr}`,
      ...file.bank.transactions.map(
        (tx) =>
          `TX: ${tx.date} | ${tx.direction} | ${tx.amountPkr} | ${tx.balanceAfterPkr} | ${tx.description}`,
      ),
    ];
    docs.push({ filename: `${file.id}-bank-statement.pdf`, kind: "bank_statement", lines });
  }

  const cnic = identity(file, "cnic");
  docs.push({
    filename: `${file.id}-cnic.pdf`,
    kind: "cnic",
    lines: [
      ...header("CNIC", cnic),
      "ADDRESS: Sample address, fictional, for the demo packet only",
    ],
  });

  if (file.noc) {
    const person = identity(file, "noc");
    const lines = [
      ...header("NOC", person),
      `EMPLOYER: ${file.noc.employer}`,
      `ROLE: ${file.noc.role}`,
    ];
    if (file.noc.statedMonthlySalaryPkr != null) {
      lines.push(`STATED_MONTHLY_SALARY_PKR: ${file.noc.statedMonthlySalaryPkr}`);
    }
    if (file.noc.leaveFrom) lines.push(`LEAVE_FROM: ${file.noc.leaveFrom}`);
    if (file.noc.leaveTo) lines.push(`LEAVE_TO: ${file.noc.leaveTo}`);
    docs.push({ filename: `${file.id}-noc.pdf`, kind: "noc", lines });
  }

  if (file.tax) {
    const person = identity(file, "tax");
    const lines = [
      ...header("TAX", person),
      `TAX_YEAR: ${file.tax.taxYear}`,
      `DECLARED_ANNUAL_INCOME_PKR: ${file.tax.declaredAnnualIncomePkr}`,
    ];
    if (file.tax.ntn) lines.push(`NTN: ${file.tax.ntn}`);
    docs.push({ filename: `${file.id}-tax-return.pdf`, kind: "tax", lines });
  }

  if (file.refusal) {
    const person = identity(file, "refusal");
    docs.push({
      filename: `${file.id}-refusal.pdf`,
      kind: "refusal",
      lines: [
        ...header("REFUSAL", person),
        `REFUSAL_DATE: ${file.refusal.date}`,
        `AUTHORITY: ${file.refusal.authority}`,
        `ROUTE: ${file.refusal.route}`,
        `CLAUSES: ${file.refusal.quotedClauses.join("; ")}`,
        `EXCERPT: ${file.refusal.excerpt}`,
      ],
    });
  }

  if (file.destination === "schengen") {
    const person = identity(file, "itinerary");
    docs.push({
      filename: `${file.id}-itinerary.pdf`,
      kind: "itinerary",
      lines: [
        ...header("ITINERARY", person),
        `ACCOMMODATION: ${file.accommodation ?? "none"}`,
        `INSURANCE_IN_FILE: ${yesNo(file.insuranceInFile)}`,
        `DURATION_DAYS: ${file.durationDays ?? ""}`,
        `PURPOSE: ${file.purpose}`,
      ],
    });
  }

  return docs;
}

export function packetText(file: VisaFile): string {
  return sampleDocuments(file)
    .map((doc) => doc.lines.join("\n"))
    .join("\n\n");
}

function fieldMap(chunk: string): Record<string, string> {
  const map: Record<string, string> = {};
  for (const raw of chunk.split(/\r?\n/)) {
    const line = raw.trim();
    const match = line.match(/^([A-Z_]+):\s*(.*)$/);
    if (!match) continue;
    map[match[1]] = match[2].trim();
  }
  return map;
}

function sourceFromDocument(value: string | undefined): DocSource | null {
  switch (value) {
    case "APPLICATION":
      return "application";
    case "BANK_STATEMENT":
      return "bank_statement";
    case "CNIC":
      return "cnic";
    case "NOC":
      return "noc";
    case "TAX":
      return "tax";
    case "REFUSAL":
      return "refusal";
    case "ITINERARY":
      return "itinerary";
    default:
      return null;
  }
}

function numberField(map: Record<string, string>, key: string): number | undefined {
  if (!(key in map) || map[key] === "") return undefined;
  const value = Number(map[key]);
  return Number.isFinite(value) ? value : undefined;
}

export function parseSampleBundle(text: string): VisaFile {
  if (!text.includes(MARKER)) {
    throw new Error("This file is not a Parwaaz sample packet.");
  }
  const chunks = text
    .split(new RegExp(`(?=${MARKER})`))
    .map((chunk) => chunk.trim())
    .filter((chunk) => chunk.includes(MARKER));

  const file: VisaFile = {
    id: "upload",
    fictional: /fictional sample/i.test(text),
    applicantName: "",
    destination: "uk-student",
    destinationDetail: "",
    purpose: "",
    insuranceInFile: false,
    fx: {
      pkrPerGbp: 372,
      pkrPerEur: 310,
      asOf: "2026-12-01",
      note: "Rate taken from the sample packet.",
    },
    identities: [],
  };
  let sawDestination = false;

  for (const chunk of chunks) {
    const map = fieldMap(chunk);
    const source = sourceFromDocument(map.DOCUMENT);
    if (!source) continue;
    if (map.APPLICANT) {
      file.identities.push({
        source,
        name: map.APPLICANT,
        fatherName: map.FATHER,
        cnic: map.CNIC,
        passport: map.PASSPORT,
      });
    }
    if (map.DESTINATION === "uk-student" || map.DESTINATION === "uk-visitor" || map.DESTINATION === "schengen") {
      file.destination = map.DESTINATION;
      sawDestination = true;
    }
    if (map.DESTINATION_DETAIL) file.destinationDetail = map.DESTINATION_DETAIL;
    if (map.PURPOSE) file.purpose = map.PURPOSE;
    if (map.INSTITUTION) file.institution = map.INSTITUTION;
    if (map.COURSE) file.course = map.COURSE;
    if (map.COURSE_START) file.courseStart = map.COURSE_START;
    if (map.STUDY_LOCATION === "london" || map.STUDY_LOCATION === "outside-london") {
      file.studyLocation = map.STUDY_LOCATION;
    }
    const duration = numberField(map, "DURATION_DAYS");
    if (duration != null) file.durationDays = duration;
    const tuition = numberField(map, "TUITION_TOTAL_GBP");
    if (tuition != null) file.tuitionTotalGbp = tuition;
    const paid = numberField(map, "TUITION_PAID_GBP");
    if (paid != null) file.tuitionPaidGbp = paid;
    if (map.ACCOMMODATION === "hotel" || map.ACCOMMODATION === "host" || map.ACCOMMODATION === "none") {
      file.accommodation = map.ACCOMMODATION;
    }
    if (map.INSURANCE_IN_FILE === "yes") file.insuranceInFile = true;
    const gbp = numberField(map, "FX_PKR_PER_GBP");
    const eur = numberField(map, "FX_PKR_PER_EUR");
    if (gbp) file.fx.pkrPerGbp = gbp;
    if (eur) file.fx.pkrPerEur = eur;
    if (map.FX_AS_OF) file.fx.asOf = map.FX_AS_OF;

    if (source === "bank_statement") {
      const transactions = chunk
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line.startsWith("TX:"))
        .map((line) => {
          const parts = line.slice(3).split("|").map((part) => part.trim());
          const [date, rawDirection, amount, balance, ...description] = parts;
          if (rawDirection !== "credit" && rawDirection !== "debit") {
            throw new Error(`Bad transaction line: ${line}`);
          }
          const direction: "credit" | "debit" = rawDirection;
          return {
            date,
            direction,
            amountPkr: Number(amount),
            balanceAfterPkr: Number(balance),
            description: description.join(" | "),
          };
        });
      const opening = numberField(map, "OPENING_BALANCE") ?? 0;
      const closing =
        transactions.at(-1)?.balanceAfterPkr ??
        numberField(map, "CLOSING_BALANCE") ??
        opening;
      file.bank = {
        bankName: map.BANK ?? "Bank",
        accountMasked: map.ACCOUNT ?? "****",
        periodStart: map.PERIOD_START ?? transactions[0]?.date ?? "",
        periodEnd: map.PERIOD_END ?? transactions.at(-1)?.date ?? "",
        openingBalancePkr: opening,
        closingBalancePkr: closing,
        transactions,
      };
    }

    if (source === "tax") {
      file.tax = {
        taxYear: map.TAX_YEAR ?? "",
        declaredAnnualIncomePkr: numberField(map, "DECLARED_ANNUAL_INCOME_PKR") ?? 0,
        ntn: map.NTN,
      };
    }

    if (source === "noc") {
      file.noc = {
        employer: map.EMPLOYER ?? "",
        role: map.ROLE ?? "",
        statedMonthlySalaryPkr: numberField(map, "STATED_MONTHLY_SALARY_PKR"),
        leaveFrom: map.LEAVE_FROM,
        leaveTo: map.LEAVE_TO,
      };
    }

    if (source === "refusal") {
      file.refusal = {
        date: map.REFUSAL_DATE ?? "",
        authority: map.AUTHORITY ?? "",
        route: map.ROUTE ?? "",
        quotedClauses: (map.CLAUSES ?? "")
          .split(";")
          .map((clause) => clause.trim())
          .filter(Boolean),
        excerpt: map.EXCERPT ?? "",
      };
    }
  }

  const anchor =
    file.identities.find((item) => item.source === "cnic") ??
    file.identities.find((item) => item.source === "application") ??
    file.identities.find((item) => item.source === "bank_statement");
  file.applicantName = anchor?.name ?? "";
  file.fatherName = anchor?.fatherName;
  if (!file.applicantName || !sawDestination) {
    throw new Error(
      "The sample packet needs an applicant name and a DESTINATION line. Upload the whole packet, or use Try demo.",
    );
  }
  if (!file.destinationDetail) file.destinationDetail = file.destination;
  if (!file.purpose) file.purpose = file.destinationDetail;
  return file;
}

export function isSampleText(text: string): boolean {
  return text.includes(MARKER);
}
