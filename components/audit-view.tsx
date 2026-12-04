"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Stamp } from "@/components/graphics";
import { usePrefs } from "@/components/prefs";
import {
  destinationName,
  formatLong,
  formatMoney,
  formatPkr,
  isolateLatin,
  type AuditPayload,
  type Finding,
} from "@/lib/domain";

function FindingRow({ finding, lang }: { finding: Finding; lang: "en" | "ur" }) {
  const { t } = usePrefs();
  const label = {
    critical: t.severityCritical,
    major: t.severityMajor,
    minor: t.severityMinor,
    info: t.severityInfo,
  }[finding.severity];
  return (
    <article className="border-t border-[var(--line)] py-4">
      <p className="text-sm font-bold text-[var(--stamp)]">{label}</p>
      <h3 className="mt-1 text-xl font-bold">{lang === "ur" ? isolateLatin(finding.titleUr) : finding.titleEn}</h3>
      <p className="mt-2 max-w-3xl">{lang === "ur" ? isolateLatin(finding.detailUr) : finding.detailEn}</p>
      <p className="mt-2 max-w-3xl font-bold">{lang === "ur" ? isolateLatin(finding.fixUr) : finding.fixEn}</p>
    </article>
  );
}

function UrduBriefing({ text }: { text: string }) {
  const { t } = usePrefs();
  const [note, setNote] = useState("");
  const [playing, setPlaying] = useState(false);

  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  async function play() {
    if (playing) {
      window.speechSynthesis?.cancel();
      setPlaying(false);
      return;
    }
    setPlaying(true);
    setNote("");
    try {
      const response = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const type = response.headers.get("content-type") ?? "";
      if (type.includes("audio")) {
        const url = URL.createObjectURL(await response.blob());
        const audio = new Audio(url);
        audio.onended = () => setPlaying(false);
        setNote(t.audioCloud);
        await audio.play();
        return;
      }
      const data = (await response.json()) as { text?: string };
      speak(data.text || text);
    } catch {
      speak(text);
    }
  }

  function speak(value: string) {
    if (!window.speechSynthesis) {
      setNote(t.noUrduVoice);
      setPlaying(false);
      return;
    }
    const voices = window.speechSynthesis.getVoices();
    const urdu = voices.find((voice) => voice.lang.toLowerCase().startsWith("ur"));
    setNote(voices.length && !urdu ? t.noUrduVoice : t.audioBrowser);
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(value);
    utterance.lang = urdu?.lang ?? "ur-PK";
    if (urdu) utterance.voice = urdu;
    utterance.rate = 0.92;
    utterance.onend = () => setPlaying(false);
    window.speechSynthesis.speak(utterance);
  }

  return (
    <section className="border-y border-[var(--ink)] py-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 className="text-3xl font-bold">{t.familyTitle}</h2>
        <button type="button" className="btn" onClick={play} aria-pressed={playing}>
          {playing ? t.stopAudio : t.playUrdu}
        </button>
      </div>
      {note && <p className="mt-3 text-sm">{note}</p>}
      <p className="urdu mt-4 max-w-3xl" lang="ur" dir="rtl">{isolateLatin(text)}</p>
    </section>
  );
}

export function AuditView({ audit, canDelete }: { audit: AuditPayload; canDelete: boolean }) {
  const { t, prefs } = usePrefs();
  const router = useRouter();
  const lang = prefs.lang;
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [copied, setCopied] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const flags = audit.findings.filter((finding) => finding.severity !== "info");
  const band = {
    "not-ready": t.bandNotReady,
    "needs-work": t.bandNeedsWork,
    "nearly-ready": t.bandNearly,
    ready: t.bandReady,
  }[audit.band];

  async function copyLetter() {
    try {
      await navigator.clipboard.writeText(audit.coverLetter);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  async function remove() {
    const response = await fetch(`/api/audits/${audit.id}`, { method: "DELETE" });
    if (response.ok) router.push("/");
  }

  return (
    <article className="stack">
      <p className="flex flex-wrap gap-3">
        <Link className="btn-line" href="/">{t.back}</Link>
        <Link className="btn-line" href="/#try">{t.anotherFile}</Link>
      </p>
      <header className="flex flex-wrap items-end justify-between gap-6 border-b border-[var(--ink)] pb-6">
        <div>
          <p className="text-sm font-bold">{audit.engine === "gemini" ? t.liveGemini : t.fallbackDemo}{audit.mode === "demo" ? ` · ${t.fictional}` : ""}</p>
          <h1 className="mt-2 text-4xl font-bold" dir="ltr">{audit.file.applicantName}</h1>
          <p className="mt-2">{destinationName(audit.file.destination, lang)}</p>
          <p className="text-sm text-[var(--quiet)]">{t.checkedOn} {formatLong(audit.asOf)}</p>
        </div>
        <div className="flex items-center gap-4">
          <Stamp label={band} />
          <p className="text-6xl font-bold" aria-label={`${audit.score} / 100. ${band}`}>{audit.score}</p>
        </div>
      </header>
      {(lang === "ur" ? audit.demoNoteUr : audit.demoNoteEn) && (
        <p className="border-s-4 border-[var(--stamp)] ps-3">{lang === "ur" ? isolateLatin(audit.demoNoteUr ?? "") : audit.demoNoteEn}</p>
      )}
      <p className="text-sm">{t.privacy}</p>
      <UrduBriefing text={audit.summaryUr} />
      <section aria-label={t.flagsTitle}>
        <h2 className="text-3xl font-bold">{t.flagsTitle}</h2>
        {flags.length === 0 && <p className="mt-3">{t.clearTitle}</p>}
        {flags.map((finding) => <FindingRow key={finding.id} finding={finding} lang={lang} />)}
      </section>
      {audit.funds && (
        <section>
          <h2 className="text-3xl font-bold">{t.fundsTitle}</h2>
          <p className="mt-3 max-w-3xl">{lang === "ur" ? isolateLatin(audit.funds.ruleUr) : audit.funds.ruleEn}</p>
          <table className="mt-3">
            <tbody>
              <tr><th scope="row">{t.required}</th><td dir="ltr">{formatMoney(audit.funds.currency, audit.funds.required)}</td></tr>
              <tr><th scope="row">{t.seasoned}</th><td dir="ltr">{formatMoney(audit.funds.currency, audit.funds.seasonedForeign)} · {formatPkr(audit.funds.seasonedPkr)}</td></tr>
              <tr><th scope="row">{t.closing}</th><td dir="ltr">{formatMoney(audit.funds.currency, audit.funds.closingForeign)} · {formatPkr(audit.funds.closingPkr)}</td></tr>
            </tbody>
          </table>
        </section>
      )}
      <section>
        <h2 className="text-3xl font-bold">{t.estimateTitle}</h2>
        <p className="mt-3 max-w-3xl">{lang === "ur" ? audit.estimate.noteUr : audit.estimate.noteEn}</p>
        <p className="mt-2" dir="ltr">PKR {audit.estimate.feeLowPkr.toLocaleString("en-GB")}–{audit.estimate.feeHighPkr.toLocaleString("en-GB")} · {audit.estimate.daysLow}–{audit.estimate.daysHigh} days · ~{audit.estimate.minutesHere} min here</p>
      </section>
      <section>
        <h2 className="text-3xl font-bold">{t.traceTitle}</h2>
        <ol className="mt-3">
          {audit.trace.map((step, index) => (
            <li key={`${step.tool}-${index}`} className="border-t border-[var(--line)] py-3">
              <p className="font-bold">{lang === "ur" ? step.titleUr : step.titleEn}</p>
              <p>{lang === "ur" ? step.resultSummaryUr : step.resultSummaryEn}</p>
              <p className="text-sm text-[var(--quiet)]" dir="ltr">{step.invokedBy} · {step.durationMs} ms · {step.ok ? "ok" : "failed"}</p>
            </li>
          ))}
        </ol>
      </section>
      <section>
        <h2 className="text-3xl font-bold">{t.behindTitle}</h2>
        <p className="mt-2 text-sm">{audit.grounding.noteEn}</p>
        <ul className="mt-2">
          {audit.grounding.sources.map((source) => (
            <li key={source.url}><a className="underline" href={source.url}>{source.title}</a> <span dir="ltr">({source.asOf})</span></li>
          ))}
        </ul>
        <table className="mono mt-4">
          <thead><tr><th>Agent</th><th>Model</th><th>Tokens</th><th>ms</th></tr></thead>
          <tbody>
            {(audit.usage ?? []).map((call, index) => (
              <tr key={`${call.agent}-${index}`}>
                <td>{call.agent}</td>
                <td dir="ltr">{call.model}</td>
                <td dir="ltr">{call.totalTokens}</td>
                <td dir="ltr">{call.latencyMs}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section>
        <h2 className="text-3xl font-bold">{t.checklistTitle}</h2>
        <ul>
          {audit.checklist.map((item) => (
            <li key={item.id} className="border-t border-[var(--line)]">
              <label className="flex min-h-11 items-start gap-3 py-3">
                <input type="checkbox" className="mt-1 size-5" checked={Boolean(checked[item.id])} onChange={() => setChecked((current) => ({ ...current, [item.id]: !current[item.id] }))} />
                <span>{lang === "ur" ? isolateLatin(item.ur) : item.en}</span>
              </label>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-3xl font-bold">{t.letterTitle}</h2>
          <button type="button" className="btn-line" onClick={copyLetter}>{copied ? t.copied : t.copyLetter}</button>
        </div>
        <p className="mt-2 text-sm text-[var(--quiet)]">{t.letterNote}</p>
        <pre className="mt-4 max-w-3xl whitespace-pre-wrap" dir="ltr">{audit.coverLetter}</pre>
      </section>
      <section>
        <h2 className="text-3xl font-bold">{t.documentsTitle}</h2>
        <p className="text-sm">{t.filesNotStored}. {t.retentionNote}</p>
        <ul>
          {audit.documents.map((doc) => (
            <li key={doc.sha256 + doc.name} className="border-t border-[var(--line)] py-2" dir="ltr">{doc.name} · {doc.bytes.toLocaleString("en-GB")} bytes · {doc.sha256.slice(0, 12)}</li>
          ))}
        </ul>
      </section>
      <div className="no-print flex flex-wrap gap-3">
        <a className="btn" href={`/api/audits/${audit.id}/report`}>{t.downloadReport}</a>
        {canDelete && !confirming && <button type="button" className="btn-line" onClick={() => setConfirming(true)}>{t.deleteAudit}</button>}
        {canDelete && confirming && <button type="button" className="btn" onClick={remove}>{t.confirmDelete}</button>}
      </div>
    </article>
  );
}

export function MissingAudit() {
  const { t } = usePrefs();
  return (
    <div role="alert">
      <h1 className="text-4xl font-bold">{t.missingTitle}</h1>
      <p className="mt-3 max-w-xl">{t.missingBody}</p>
      <p className="mt-6"><Link className="btn-line" href="/">{t.back}</Link></p>
    </div>
  );
}
