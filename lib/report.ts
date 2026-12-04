import { dayMonthYear } from "@/lib/display";
import { destinationName, formatMoney, formatPkr, type AuditPayload, type Finding, type ScoreBand } from "@/lib/domain";
import { estimateTextWidth, PdfDoc, wrapPdfText } from "@/lib/pdf";

const COLORS = {
  emerald: "#0b5c42",
  emeraldLight: "#e7f6ef",
  gold: "#d4a017",
  ink: "#14221c",
  muted: "#475569",
  mint: "#f4f7f5",
  border: "#cbd5e1",
  mintBorder: "#d5e0da",
  white: "#ffffff",
  track: "#dce7e2",
  crimson: "#8f1d2c",
  crimsonBg: "#fdecee",
  amber: "#92400e",
  amberBg: "#fff8e6",
  amberBar: "#b45309",
  infoBg: "#edf8f2",
  disclaimerBg: "#f8fafc",
} as const;

function bandMeta(band: ScoreBand): { label: string; color: string; bg: string } {
  if (band === "not-ready") return { label: "NOT READY TO FILE", color: COLORS.crimson, bg: COLORS.crimsonBg };
  if (band === "needs-work") return { label: "NEEDS WORK", color: COLORS.amberBar, bg: COLORS.amberBg };
  if (band === "nearly-ready") return { label: "NEARLY READY", color: COLORS.emerald, bg: COLORS.emeraldLight };
  return { label: "READY TO REVIEW", color: COLORS.emerald, bg: COLORS.emeraldLight };
}

function severityMeta(severity: Finding["severity"]): { label: string; accent: string; bg: string } {
  if (severity === "critical") return { label: "CRITICAL", accent: COLORS.crimson, bg: COLORS.crimsonBg };
  if (severity === "major") return { label: "MAJOR", accent: COLORS.amberBar, bg: COLORS.amberBg };
  if (severity === "minor") return { label: "MINOR", accent: COLORS.amber, bg: COLORS.amberBg };
  return { label: "IN ORDER", accent: COLORS.emerald, bg: COLORS.infoBg };
}

function drawSectionHeading(doc: PdfDoc, title: string): void {
  doc.ensureSpace(44);
  doc.drawText(title, doc.marginLeft, doc.y, "F2", 11, COLORS.emerald);
  doc.drawLine(doc.marginLeft, doc.y - 5, doc.marginLeft + doc.contentWidth, doc.y - 5, COLORS.mintBorder, 1);
  doc.y -= 20;
}

export function auditReportPdf(audit: AuditPayload): Uint8Array {
  const doc = new PdfDoc();
  const left = doc.marginLeft;
  const right = left + doc.contentWidth;

  // 1. Page 1 Brand Header Banner (full width top strip)
  const bannerTop = 792;
  const bannerHeight = 76;
  doc.fillBox(0, bannerTop, doc.pageWidth, bannerHeight, COLORS.emerald);
  doc.fillBox(0, bannerTop - bannerHeight, doc.pageWidth, 3, COLORS.gold);

  doc.drawText("PARWAAZ AI", left, 754, "F2", 18, COLORS.white);
  doc.drawText("Pre-Submission Visa File & Financial Audit Report", left, 736, "F1", 9.5, COLORS.emeraldLight);

  doc.drawRightText(`Checked: ${dayMonthYear(audit.asOf)}`, right, 756, "F2", 9, COLORS.white);
  const shortRef = audit.id.length > 18 ? `${audit.id.slice(0, 16)}...` : audit.id;
  doc.drawRightText(`Ref: ${shortRef}`, right, 738, "F4", 8, COLORS.emeraldLight);

  doc.y = 696;

  // 2. Executive Summary & Score Card
  const meta = bandMeta(audit.band);
  const summaryTop = doc.y;
  const summaryHeight = 96;
  doc.fillBox(left, summaryTop, doc.contentWidth, summaryHeight, COLORS.mint);
  doc.strokeBox(left, summaryTop, doc.contentWidth, summaryHeight, COLORS.mintBorder, 0.9);
  doc.fillBox(left, summaryTop, 4, summaryHeight, COLORS.emerald);

  const applicantLines = wrapPdfText(audit.file.applicantName, 310, "F2", 14.5).slice(0, 2);
  let infoY = summaryTop - 22;
  for (const line of applicantLines) {
    doc.drawText(line, left + 16, infoY, "F2", 14.5, COLORS.ink);
    infoY -= 17;
  }
  const destLabel = destinationName(audit.file.destination, "en");
  doc.drawText(destLabel, left + 16, infoY, "F2", 10, COLORS.emerald);
  infoY -= 15;

  const engineLabel =
    audit.mode === "demo"
      ? audit.engine === "gemini"
        ? "Practice Demo (Live Gemini + Deterministic Checks)"
        : "Practice Demo (Deterministic Runtime)"
      : "Live Audit (Gemini Multimodal + Deterministic Checks)";
  doc.drawText(`Mode: ${engineLabel}`, left + 16, infoY, "F1", 8.5, COLORS.muted);
  doc.drawText("Privacy: Originals not stored | PII masked | Auto-deleted in 7 days", left + 16, infoY - 12, "F3", 8, COLORS.muted);

  // Right-side score block inside Executive Card
  const scoreX = left + 356;
  const scoreW = doc.contentWidth - 368;
  doc.fillBox(scoreX, summaryTop - 10, scoreW, summaryHeight - 20, COLORS.white);
  doc.strokeBox(scoreX, summaryTop - 10, scoreW, summaryHeight - 20, COLORS.mintBorder, 0.75);

  const scoreStr = `${audit.score} / 100`;
  doc.drawRightText(scoreStr, scoreX + scoreW - 12, summaryTop - 33, "F2", 20, meta.color);

  const pillW = Math.min(scoreW - 24, estimateTextWidth(meta.label, "F2", 7.5) + 16);
  const pillX = scoreX + scoreW - 12 - pillW;
  doc.fillBox(pillX, summaryTop - 42, pillW, 16, meta.bg);
  doc.drawRightText(meta.label, scoreX + scoreW - 20, summaryTop - 53, "F2", 7.5, meta.color);

  const barX = scoreX + 12;
  const barW = scoreW - 24;
  const barTop = summaryTop - 66;
  doc.fillBox(barX, barTop, barW, 8, COLORS.track);
  const fillW = Math.max(0, Math.min(barW, (barW * audit.score) / 100));
  if (fillW > 0) {
    doc.fillBox(barX, barTop, fillW, 8, meta.color);
  }

  doc.y = summaryTop - summaryHeight - 20;

  // 3. Financial & 28-Day Seasoning KPI Strip
  if (audit.funds) {
    const f = audit.funds;
    const ruleLines = wrapPdfText(`${f.ruleEn} Rate: ${f.fxLabel} (illustrative).`, doc.contentWidth - 8, "F3", 8.5);
    const needed = 24 + 58 + ruleLines.length * 11 + 18;
    doc.ensureSpace(needed);
    drawSectionHeading(doc, "FINANCIAL & 28-DAY SEASONING CHECK");

    const gap = 8;
    const cardW = (doc.contentWidth - gap * 3) / 4;
    const cardH = 54;
    const cardTop = doc.y;

    const kpis = [
      {
        label: "REQUIRED BENCHMARK",
        main: f.partial && f.required === 0 ? "Trip days needed" : formatMoney(f.currency, f.required),
        sub: f.tuitionOutstanding > 0 ? `Incl. ${formatMoney(f.currency, f.tuitionOutstanding)} tuition` : "Maintenance rule",
        color: COLORS.ink,
        bg: COLORS.white,
      },
      {
        label: "28-DAY SEASONED MIN",
        main: formatPkr(f.seasonedPkr),
        sub: `Approx. ${formatMoney(f.currency, f.seasonedForeign)}`,
        color: COLORS.ink,
        bg: COLORS.white,
      },
      {
        label: "CLOSING BALANCE",
        main: formatPkr(f.closingPkr),
        sub: `Approx. ${formatMoney(f.currency, f.closingForeign)}`,
        color: COLORS.ink,
        bg: COLORS.white,
      },
      {
        label: "GAP / STATUS",
        main:
          f.shortfallForeign > 0
            ? `Short ${formatMoney(f.currency, f.shortfallForeign)}`
            : f.partial
              ? "Partial check"
              : "Covered",
        sub: `Statement age: ${f.statementAgeDays}d`,
        color: f.shortfallForeign > 0 ? COLORS.crimson : COLORS.emerald,
        bg: f.shortfallForeign > 0 ? COLORS.crimsonBg : COLORS.infoBg,
      },
    ];

    kpis.forEach((kpi, index) => {
      const kx = left + index * (cardW + gap);
      doc.fillBox(kx, cardTop, cardW, cardH, kpi.bg);
      doc.strokeBox(kx, cardTop, cardW, cardH, COLORS.mintBorder, 0.75);
      doc.drawText(kpi.label, kx + 8, cardTop - 13, "F2", 6.8, COLORS.muted);
      doc.drawText(kpi.main, kx + 8, cardTop - 30, "F2", 10, kpi.color);
      doc.drawText(kpi.sub, kx + 8, cardTop - 44, "F1", 7.8, COLORS.muted);
    });

    doc.y = cardTop - cardH - 10;
    doc.y = doc.drawLines(ruleLines, left, doc.y, "F3", 8.5, 11, COLORS.muted) - 10;
  }

  // 4. Forensic Red Flags & Findings
  drawSectionHeading(doc, "FORENSIC FINDINGS & WHAT TO FIX");

  const innerW = doc.contentWidth - 26;
  for (const finding of audit.findings) {
    const sMeta = severityMeta(finding.severity);
    const titleLines = wrapPdfText(finding.titleEn, innerW - 86, "F2", 10);
    const detailLines = wrapPdfText(finding.detailEn, innerW, "F1", 8.8);
    const fixLines = wrapPdfText(`Recommended fix: ${finding.fixEn}`, innerW, "F2", 8.8);
    const evidenceLines = finding.evidence
      ? wrapPdfText(`Evidence: ${finding.evidence}`, innerW, "F4", 7.8)
      : [];

    const cardHeight =
      14 +
      titleLines.length * 13 +
      4 +
      detailLines.length * 11.5 +
      4 +
      fixLines.length * 11.5 +
      (evidenceLines.length ? 4 + evidenceLines.length * 10 : 0) +
      10;

    doc.ensureSpace(cardHeight + 8);
    const cardTop = doc.y;
    doc.fillBox(left, cardTop, doc.contentWidth, cardHeight, sMeta.bg);
    doc.strokeBox(left, cardTop, doc.contentWidth, cardHeight, COLORS.border, 0.65);
    doc.fillBox(left, cardTop, 4, cardHeight, sMeta.accent);

    // Severity pill at top-right of card
    const badgeW = estimateTextWidth(sMeta.label, "F2", 7.2) + 14;
    const badgeX = right - 10 - badgeW;
    doc.fillBox(badgeX, cardTop - 9, badgeW, 15, COLORS.white);
    doc.strokeBox(badgeX, cardTop - 9, badgeW, 15, sMeta.accent, 0.65);
    doc.drawRightText(sMeta.label, right - 17, cardTop - 19, "F2", 7.2, sMeta.accent);

    let cy = cardTop - 20;
    cy = doc.drawLines(titleLines, left + 14, cy, "F2", 10, 13, COLORS.ink) - 2;
    cy = doc.drawLines(detailLines, left + 14, cy, "F1", 8.8, 11.5, COLORS.ink) - 2;
    cy = doc.drawLines(fixLines, left + 14, cy, "F2", 8.8, 11.5, sMeta.accent);
    if (evidenceLines.length) {
      cy -= 2;
      doc.drawLines(evidenceLines, left + 14, cy, "F4", 7.8, 10, COLORS.muted);
    }

    doc.y = cardTop - cardHeight - 9;
  }

  doc.y -= 6;

  // 5. Pre-Submission Action Checklist
  if (audit.checklist.length) {
    drawSectionHeading(doc, "BEFORE YOU SUBMIT - ACTION CHECKLIST");
    for (const item of audit.checklist) {
      const lines = wrapPdfText(item.en, doc.contentWidth - 24, "F1", 9);
      const rowH = Math.max(16, lines.length * 12) + 4;
      doc.ensureSpace(rowH);
      const boxTop = doc.y + 7;
      doc.strokeBox(left + 2, boxTop, 9, 9, COLORS.emerald, 1);
      doc.y = doc.drawLines(lines, left + 18, doc.y, "F1", 9, 12, COLORS.ink) - 4;
    }
    doc.y -= 6;
  }

  // 6. Draft Embassy Cover Letter (cleanly paginated letter sheet)
  if (doc.y < 380) {
    doc.newPage();
  }
  drawSectionHeading(doc, "DRAFT COVER LETTER (REVIEW BEFORE SENDING)");
  const letterLines = wrapPdfText(audit.coverLetter, doc.contentWidth - 28, "F1", 9);
  let cursorIdx = 0;
  while (cursorIdx < letterLines.length) {
    if (doc.y - 60 < doc.bottomLimit) {
      doc.newPage();
    }
    const maxLinesFit = Math.max(1, Math.floor((doc.y - doc.bottomLimit - 24) / 12));
    const slice = letterLines.slice(cursorIdx, cursorIdx + maxLinesFit);
    cursorIdx += slice.length;
    while (slice.length > 1 && slice[0] === "") slice.shift();
    while (slice.length > 1 && slice[slice.length - 1] === "") slice.pop();
    const boxH = slice.length * 12 + 22;
    const boxTop = doc.y;
    doc.fillBox(left, boxTop, doc.contentWidth, boxH, COLORS.white);
    doc.strokeBox(left, boxTop, doc.contentWidth, boxH, COLORS.border, 0.8);
    doc.drawLines(slice, left + 14, boxTop - 16, "F1", 9, 12, COLORS.ink);
    doc.y = boxTop - boxH - 12;
  }

  // 7. Official Rules, Estimate & Agent Trace
  drawSectionHeading(doc, "OFFICIAL RULES, ESTIMATE & AGENT TRACE");

  const ruleNoteLines = wrapPdfText(audit.grounding.noteEn, doc.contentWidth, "F1", 8.8);
  doc.ensureSpace(ruleNoteLines.length * 11.5 + 16);
  doc.y = doc.drawLines(ruleNoteLines, left, doc.y, "F1", 8.8, 11.5, COLORS.ink) - 2;

  for (const source of audit.grounding.sources) {
    const srcLines = wrapPdfText(`- ${source.title} (${source.asOf}): ${source.url}`, doc.contentWidth - 8, "F4", 7.8);
    doc.ensureSpace(srcLines.length * 10.5 + 4);
    doc.y = doc.drawLines(srcLines, left + 8, doc.y, "F4", 7.8, 10.5, COLORS.emerald) - 2;
  }

  const estimateText = `Typical Pakistani consultant review: PKR ${audit.estimate.feeLowPkr.toLocaleString("en-GB")} to ${audit.estimate.feeHighPkr.toLocaleString("en-GB")} (${audit.estimate.daysLow}-${audit.estimate.daysHigh} days) vs. ~${audit.estimate.minutesHere} minutes here. ${audit.estimate.noteEn}`;
  const estLines = wrapPdfText(estimateText, doc.contentWidth, "F3", 8.5);
  doc.ensureSpace(estLines.length * 11 + 10);
  doc.y -= 4;
  doc.y = doc.drawLines(estLines, left, doc.y, "F3", 8.5, 11, COLORS.muted) - 8;

  if (audit.trace.length) {
    doc.ensureSpace(34);
    doc.drawText("Agent Verification Trace", left, doc.y, "F2", 9.5, COLORS.ink);
    doc.y -= 14;
    for (const step of audit.trace) {
      const actor = step.invokedBy === "gemini" ? "Gemini" : step.invokedBy === "runtime" ? "TypeScript" : "Sample";
      const line = `${step.tool} [${actor}, ${step.durationMs} ms] - ${step.resultSummaryEn}`;
      const wrapped = wrapPdfText(line, doc.contentWidth - 10, "F4", 7.6);
      doc.ensureSpace(wrapped.length * 10 + 4);
      doc.y = doc.drawLines(wrapped, left + 6, doc.y, "F4", 7.6, 10, COLORS.muted) - 2;
    }
    doc.y -= 8;
  }

  // 8. Statutory Regulatory Disclaimer Box (per SRS 7.2 & Pakistan Emigration Ordinance 1979)
  const disclaimerText =
    "Legal Disclaimer: Parwaaz AI is an automated pre-submission reading aid, not a law firm, immigration consultancy, embassy affiliate, or licensed Overseas Employment Promoter (OEP) under Pakistan's Emigration Ordinance 1979. Scores and draft letters are not legal advice and cannot guarantee visa issuance. Confirm rules on the destination government website and verify foreign employment or OEPs at beoe.gov.pk.";
  const discLines = wrapPdfText(disclaimerText, doc.contentWidth - 20, "F3", 8);
  const discH = discLines.length * 10.5 + 16;
  doc.ensureSpace(discH + 6);
  const discTop = doc.y;
  doc.fillBox(left, discTop, doc.contentWidth, discH, COLORS.disclaimerBg);
  doc.strokeBox(left, discTop, doc.contentWidth, discH, COLORS.border, 0.75);
  doc.drawLines(discLines, left + 10, discTop - 13, "F3", 8, 10.5, COLORS.muted);

  return doc.toUint8Array("Parwaaz AI - Pre-Submission Visa Audit (PII Masked, Not Legal Advice)");
}
