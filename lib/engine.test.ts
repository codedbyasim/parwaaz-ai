import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { runDemo } from "./audit";
import { buildAudit, traceFromTools } from "./compose";
import { fatimaFile, hassanFile } from "./fixtures";
import { levenshtein } from "./levenshtein";
import { renderPdf } from "./pdf";
import { packetText, parseSampleBundle } from "./sample-format";
import { visaFileSchema } from "./schema";
import { userFacingFailure } from "./security";
import { runTools } from "./tools";

const AS_OF = "2026-12-04";

function penalised(ids: { id: string; severity: string }[]) {
  return ids
    .filter((item) => item.severity !== "info")
    .map((item) => item.id)
    .sort();
}

test("levenshtein distance for kitten and sitting is 3", () => {
  assert.equal(levenshtein("kitten", "sitting"), 3);
  assert.equal(levenshtein("fatima noor", "fatima noor"), 0);
});

test("Fatima's sample is not ready to file", () => {
  const file = fatimaFile();
  const tools = runTools(file, AS_OF);
  assert.deepEqual(penalised(tools.findings), [
    "cnic-mismatch",
    "funds-shortfall",
    "name-mismatch",
    "noc-salary",
    "refusal-v42",
    "unseasoned-lump-sum",
  ]);
  const audit = buildAudit({
    id: "pw_test",
    createdAt: "2026-12-04T00:00:00.000Z",
    asOf: AS_OF,
    file,
    tools,
    trace: traceFromTools(tools, "runtime"),
    mode: "demo",
    engine: "demo-runtime",
    documents: [],
  });
  assert.equal(audit.score, 22);
  assert.equal(audit.band, "not-ready");
  assert.ok(audit.parking);
  assert.equal(audit.parking?.largeDeposits[0]?.insideWindow, true);
  assert.equal(audit.parking?.largeDeposits[0]?.daysBeforeEnd, 9);
  assert.ok((audit.parking?.seasonedMinPkr ?? 0) < (audit.parking?.closingBalancePkr ?? 0) - 3_000_000);
  assert.ok((audit.funds?.shortfallForeign ?? 0) > 5_000);
  assert.match(audit.coverLetter, /V 4\.2/);
  assert.match(audit.coverLetter, /Fatima Noor/);
  assert.doesNotMatch(audit.coverLetter, /sufficient funds are held/i);
  assert.match(audit.summaryUr, /[\u0600-\u06FF]/);
  assert.match(audit.summaryEn, /fictional/i);
  assert.equal(audit.trace.length, 4);
});

test("Hassan's sample is close to ready and still flags insurance", () => {
  const tools = runTools(hassanFile(), AS_OF);
  assert.deepEqual(penalised(tools.findings), ["insurance-missing"]);
  assert.equal(
    buildAudit({
      id: "pw_hassan",
      createdAt: "2026-12-04T00:00:00.000Z",
      asOf: AS_OF,
      file: hassanFile(),
      tools,
      trace: [],
      mode: "demo",
      engine: "demo-runtime",
      documents: [],
    }).score,
    96,
  );
  assert.equal(tools.funds.data?.shortfallForeign, 0);
  assert.equal(tools.refusal.data.matched.length, 0);
});

test("sample packet survives PDF text extraction", async () => {
  const { extractText } = await import("unpdf");
  const file = fatimaFile();
  const chunks: string[] = [];
  const { sampleDocuments } = await import("./sample-format");
  for (const doc of sampleDocuments(file)) {
    const pdf = renderPdf(doc.lines);
    const extracted = await extractText(pdf, { mergePages: true });
    chunks.push(extracted.text);
  }
  const parsed = parseSampleBundle(chunks.join("\n"));
  assert.equal(parsed.applicantName, "Fatima Noor");
  assert.equal(parsed.destination, "uk-student");
  assert.equal(parsed.bank?.transactions.length, file.bank?.transactions.length);
  assert.equal(parsed.noc?.statedMonthlySalaryPkr, 220_000);
  assert.equal(parsed.identities.find((item) => item.source === "noc")?.name, "Fatima Noureen");
  assert.equal(parsed.refusal?.date, "2026-08-18");
  assert.equal(parsed.fictional, true);
  const again = runTools(parsed, AS_OF);
  assert.ok(again.findings.some((finding) => finding.id === "unseasoned-lump-sum"));
});

test("plain-text packet parses without a PDF", () => {
  const parsed = parseSampleBundle(packetText(hassanFile()));
  assert.equal(parsed.applicantName, "Hassan Raza");
  assert.equal(parsed.destination, "schengen");
  assert.equal(parsed.insuranceInFile, false);
  assert.equal(parsed.accommodation, "hotel");
});

test("a UK visit compares the trip, not student tuition", () => {
  const file = {
    ...fatimaFile(),
    destination: "uk-visitor" as const,
    durationDays: 12,
    tuitionTotalGbp: undefined,
    tuitionPaidGbp: undefined,
    studyLocation: undefined,
  };
  const tools = runTools(file, AS_OF);
  assert.equal(tools.findings.some((item) => item.id === "tuition-unknown"), false);
  assert.match(tools.funds.data?.ruleEn ?? "", /No tuition/);
});

test("gemini extraction schema coerces numbers", () => {
  const parsed = visaFileSchema.parse({
    applicantName: "Sample Person",
    destination: "uk-visitor",
    insuranceInFile: "false",
    identities: [],
    bank: {
      bankName: "Bank",
      accountMasked: "****1",
      periodStart: "2026-11-01",
      periodEnd: "2026-11-30",
      openingBalancePkr: "1000",
      closingBalancePkr: "1000",
      transactions: [],
    },
  });
  assert.equal(parsed.bank?.openingBalancePkr, 1000);
  assert.equal(parsed.fictional, false);
});

test("a database error is not shown as SQL", () => {
  const shown = userFacingFailure(
    new Error('Failed query: insert into "usage_events" ("id", "audit_id") values ($1, $2)\nparams: pw_abcdef1234567890:planner'),
  );
  assert.equal(/insert|params|usage_events|pw_/.test(shown), false);
  assert.match(shown, /did not finish/);
});

test("sqlite stores and reads an audit", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "parwaaz-"));
  const previous = process.env.DATABASE_URL;
  const previousDir = process.env.DATA_DIR;
  delete process.env.DATABASE_URL;
  process.env.DATA_DIR = dir;
  try {
    const db = await import("./db/repository");
    db.resetDatabaseForTests();
    const file = hassanFile();
    const tools = runTools(file, AS_OF);
    const audit = buildAudit({
      id: "pw_db",
      createdAt: "2026-12-04T01:00:00.000Z",
      asOf: AS_OF,
      file,
      tools,
      trace: traceFromTools(tools, "runtime"),
      mode: "demo",
      engine: "demo-runtime",
      documents: [],
    });
    const owner = "ab".repeat(32);
    const other = "cd".repeat(32);
    await db.saveAudit(audit, { ownerHash: owner, visibility: "private" });
    const loaded = await db.getAudit("pw_db", owner);
    assert.equal(loaded?.audit.score, 96);
    assert.equal(loaded?.canDelete, true);
    assert.equal(await db.getAudit("pw_db", other), null);
    const list = await db.listAudits(owner);
    assert.equal(list[0]?.id, "pw_db");
    assert.equal((await db.listAudits(other)).length, 0);
    assert.equal(await db.pingDatabase(), "sqlite");

    const liveId = `pw_${"ab".repeat(32)}`;
    const planner = {
      agent: "planner" as const,
      model: "gemini-3.5-flash",
      inputTokens: 12,
      outputTokens: 4,
      totalTokens: 16,
      latencyMs: 1746,
      ok: true,
      note: "ok",
    };
    await db.recordUsage(liveId, [planner], owner);
    await db.recordUsage(liveId, [planner], owner);
    assert.equal((await db.listAudits(owner)).some((item) => item.id === liveId), false);
    assert.equal(await db.getAudit(liveId, owner), null);
    const usage = await db.usageForAudit(liveId);
    assert.equal(usage.length, 2);
    assert.ok(usage.every((row) => row.id.startsWith(`${liveId}:planner:`) && row.totalTokens === 16));
    const finished = buildAudit({
      id: liveId,
      createdAt: "2026-12-04T02:00:00.000Z",
      asOf: AS_OF,
      file,
      tools,
      trace: traceFromTools(tools, "runtime"),
      mode: "live",
      engine: "gemini",
      documents: [],
    });
    await db.saveAudit(finished, { ownerHash: owner, visibility: "private" });
    const saved = await db.getAudit(liveId, owner);
    assert.equal(saved?.audit.engine, "gemini");
    assert.equal((await db.usageForAudit(liveId)).length, 2);

    const fatimaTools = runTools(fatimaFile(), AS_OF);
    const fatima = buildAudit({
      id: "pw_fatima",
      createdAt: "2026-12-04T03:00:00.000Z",
      asOf: AS_OF,
      file: fatimaFile(),
      tools: fatimaTools,
      trace: traceFromTools(fatimaTools, "runtime"),
      mode: "demo",
      engine: "demo-runtime",
      documents: [],
    });
    await db.saveAudit(fatima, { ownerHash: owner, visibility: "public" });
    assert.equal((await db.getAudit("pw_fatima", owner))?.audit.file.applicantName, "Fatima Noor");
    if (!process.env.GEMINI_API_KEY && !process.env.GOOGLE_CLOUD_PROJECT) {
      const events: { type: string; audit?: { id: string; file: { applicantName: string } } }[] = [];
      await runDemo("fatima", (event) => events.push(event), owner);
      const done = events.find((event) => event.type === "done");
      assert.equal(done?.audit?.file.applicantName, "Fatima Noor");
      assert.ok(done?.audit && (await db.getAudit(done.audit.id, owner))?.audit.file.applicantName === "Fatima Noor");
    }
  } finally {
    if (previous === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = previous;
    if (previousDir === undefined) delete process.env.DATA_DIR;
    else process.env.DATA_DIR = previousDir;
    await rm(dir, { recursive: true, force: true });
  }
});
