import type { AuditPayload } from "@/lib/domain";
import { renderPdf } from "@/lib/pdf";

export function auditReportPdf(audit: AuditPayload): Uint8Array {
  const lines = [
    "Parwaaz file check",
    `Applicant: ${audit.file.applicantName}`,
    `Route: ${audit.file.destination}`,
    `Score: ${audit.score} / 100 (${audit.band})`,
    `Checked: ${audit.asOf}`,
    "",
    "This report stores findings only. The original documents were not kept.",
    "Identifiers such as a CNIC are masked.",
    "Readings are deleted after 7 days.",
    "This is not legal advice.",
    "",
    "What to fix",
  ];
  for (const finding of audit.findings) {
    lines.push(`${finding.severity}: ${finding.titleEn}`);
    lines.push(finding.fixEn);
    lines.push("");
  }
  lines.push("Estimate, not a quote");
  lines.push(audit.estimate.noteEn);
  lines.push(
    `A consultant file review is often about PKR ${audit.estimate.feeLowPkr.toLocaleString("en-GB")} to ${audit.estimate.feeHighPkr.toLocaleString("en-GB")}, and ${audit.estimate.daysLow} to ${audit.estimate.daysHigh} days. This check took about ${audit.estimate.minutesHere} minutes.`,
  );
  lines.push("");
  lines.push("Rules");
  lines.push(audit.grounding.noteEn);
  for (const source of audit.grounding.sources) {
    lines.push(`${source.title} (${source.asOf}) ${source.url}`);
  }
  return renderPdf(lines);
}
