import assert from "node:assert/strict";
import test from "node:test";
import { readerSchema } from "./agents";
import { parseReaderJson } from "./schema";
import { runTools } from "./tools";

test("a loose reader file for Rashid's visit yields the real findings", () => {
  const source = readerSchema.properties.identities.items.properties.source;
  assert.deepEqual(source.enum, ["application", "bank_statement", "cnic", "noc", "tax", "refusal", "itinerary"]);
  assert.equal(readerSchema.properties.bank.required.includes("transactions"), true);
  assert.equal(readerSchema.properties.refusal.required.includes("date"), true);

  const file = parseReaderJson(JSON.stringify({
    applicantName: "Rashid Mehmood Chaudhry",
    fictional: true,
    destination: "uk-visitor",
    destinationDetail: "United Kingdom, standard visitor",
    purpose: "Family visit to Manchester. The plan says there were no prior refusals.",
    statesNoPreviousRefusal: true,
    durationDays: 14,
    accommodation: "host",
    insuranceInFile: false,
    identities: [
      { source: "CNIC", name: "Rashid Mehmood Chaudhry", cnic: "35202-1234567-1" },
      { source: "Bank Statement", name: "Rashid Mehmood Chaudhry", cnic: "35202-1234567-1" },
      { source: "NOC", name: "Rasheed Mehmood Chaudhary", cnic: "35202-1234567-1" },
      { source: "Travel Plan", name: "Rashid Mehmood Chaudhry" },
      { source: "Refusal Letter", name: "Rashid Mehmood Chaudhry" },
    ],
    bank: {
      bankName: "Allied Bank",
      accountMasked: "****4419",
      periodStart: "2026-11-06",
      periodEnd: "2026-12-03",
      openingBalancePkr: 355_050,
      closingBalancePkr: 3_118_150,
      transactions: [
        {
          date: "2026-11-19",
          description: "Cash deposit",
          direction: "Credit",
          amountPkr: 2_800_000,
          balanceAfterPkr: 3_155_050,
        },
        {
          date: "2026-12-01",
          description: "Card payment",
          direction: "debit",
          amountPkr: 36_900,
          balanceAfterPkr: 3_118_150,
        },
      ],
    },
    tax: { taxYear: "2025-26", declaredAnnualIncomePkr: 960_000 },
    noc: {
      employer: "Chaudhry Traders",
      role: "Partner",
      statedMonthlySalaryPkr: 80_000,
      leaveFrom: "2026-12-20",
      leaveTo: "2027-01-10",
    },
    refusal: {
      date: "2026-03-12",
      authority: "UK Visas and Immigration",
      route: "UK Visitor",
      quotedClauses: ["Appendix V, paragraph V 4.2"],
      excerpt: "You have been refused a visit visa under Appendix V, paragraph V 4.2.",
    },
  }));

  assert.ok(file);
  assert.equal(file.destination, "uk-visitor");
  assert.equal(file.identities.find((item) => item.source === "itinerary")?.name, "Rashid Mehmood Chaudhry");
  assert.equal(file.bank?.transactions[0]?.direction, "credit");
  assert.equal(file.tuitionTotalGbp, undefined);

  const tools = runTools(file, "2026-12-04");
  assert.equal(tools.parking.data?.seasonedMinPkr, 355_050);
  assert.equal(tools.parking.data?.closingBalancePkr, 3_118_150);
  const lump = tools.findings.find((item) => item.id === "unseasoned-lump-sum");
  assert.match(lump?.detailEn ?? "", /PKR 2,800,000/);
  assert.match(lump?.detailEn ?? "", /19 November 2026/);
  assert.match(lump?.detailEn ?? "", /PKR 355,050/);
  const names = tools.findings.find((item) => item.id === "name-mismatch");
  assert.match(names?.detailEn ?? "", /NOC "Rasheed Mehmood Chaudhary"/);
  assert.match(names?.detailEn ?? "", /CNIC "Rashid Mehmood Chaudhry"/);
  const contradiction = tools.findings.find((item) => item.id === "refusal-contradicted");
  assert.match(contradiction?.detailEn ?? "", /no prior refusals/);
  assert.match(contradiction?.detailEn ?? "", /12 March 2026/);
  assert.equal(tools.findings.some((item) => item.id === "tuition-unknown"), false);
});
