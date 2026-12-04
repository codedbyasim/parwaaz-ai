import assert from "node:assert/strict";
import test from "node:test";
import { modelFailureNote, runLiveAudit } from "./agents";
import { fatimaFile, hassanFile } from "./fixtures";

test("a timeout is not described as a key refusal", () => {
  const error = new Error("This operation was aborted");
  error.name = "TimeoutError";
  const note = modelFailureNote(error);
  assert.match(note, /ran out of time/);
  assert.doesNotMatch(note, /refused by this key/);
});

test("practice files finish from the bundled extraction without waiting on a reader", async () => {
  for (const file of [fatimaFile(), hassanFile()]) {
    const started = Date.now();
    const result = await runLiveAudit({
      practice: true,
      deadline: started + 45_000,
      fileHint: file,
      asOf: "2026-12-04",
      excerpt: "",
      parts: [],
      onStep: () => undefined,
    });
    const elapsed = Date.now() - started;
    assert.ok(elapsed < 5_000, `${file.applicantName} took ${elapsed}ms`);
    assert.equal(result.file.applicantName, file.applicantName);
    assert.doesNotMatch(result.grounding.noteEn, /refused by this key/);
    assert.doesNotMatch(result.grounding.noteEn, /skipped so this reading could be saved/i);
    if (result.grounding.status === "live") assert.ok(result.grounding.sources.length > 0);
    assert.equal(result.calls.some((call) => call.agent === "reader"), false);
    assert.equal(result.calls.some((call) => call.agent === "rules"), true);
    assert.equal(result.trace.some((step) => step.tool === "submit_advice"), true);
  }
});
