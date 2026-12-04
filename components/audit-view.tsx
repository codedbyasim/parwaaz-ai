"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePrefs } from "@/components/prefs";
import { dayMonthYear, rupees } from "@/lib/display";
import {
  destinationName,
  formatMoney,
  isolateLatin,
  type AuditPayload,
  type Finding,
} from "@/lib/domain";

function speakLocal(value: string, lang: "ur" | "en", onEnd: () => void): boolean {
  if (!window.speechSynthesis) return false;
  const voices = window.speechSynthesis.getVoices();
  const wanted = lang === "en" ? "en" : "ur";
  const match = voices.find((voice) => voice.lang.toLowerCase().startsWith(wanted));
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(value);
  utterance.lang = match?.lang ?? (lang === "en" ? "en-IN" : "ur-IN");
  if (match) utterance.voice = match;
  utterance.rate = 0.92;
  utterance.onend = onEnd;
  window.speechSynthesis.speak(utterance);
  return true;
}

function ListenButton({ text, lang, onEngine }: { text: string; lang: "ur" | "en"; onEngine: (engine: string) => void }) {
  const { t } = usePrefs();
  const [playing, setPlaying] = useState(false);
  const [note, setNote] = useState("");

  function browserVoice() {
    if (!speakLocal(text, lang, () => setPlaying(false))) {
      setNote(t.noUrduVoice);
      onEngine(t.audioBrowser);
      setPlaying(false);
      return;
    }
    setNote(t.audioBrowser);
    onEngine(t.audioBrowser);
  }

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
        body: JSON.stringify({ text, lang }),
      });
      const type = response.headers.get("content-type") ?? "";
      if (type.includes("audio")) {
        const voice = response.headers.get("x-parwaaz-voice") ?? "";
        const label = voice ? `${t.audioCloud}, ${voice}` : t.audioCloud;
        const url = URL.createObjectURL(await response.blob());
        const audio = new Audio(url);
        audio.onended = () => setPlaying(false);
        setNote(label);
        onEngine(label);
        await audio.play();
        return;
      }
      browserVoice();
    } catch {
      browserVoice();
    }
  }

  return (
    <span>
      <button type="button" className="btn" onClick={play} aria-pressed={playing}>{playing ? t.stopAudio : t.suniye}</button>
      {note && <span className="mt-1 block text-sm">{note}</span>}
    </span>
  );
}

function humanize(text: string): string {
  return text
    .replaceAll("bank_statement", "bank statement")
    .replaceAll(/\bcnic\b/gi, "CNIC")
    .replaceAll(/\bnoc\b/gi, "NOC")
    .replaceAll(/\bitinerary\b/gi, "itinerary");
}

function Mixed({ text }: { text: string }) {
  const parts = humanize(text).split(
    /(\d{5}-\d{7}-\d|\d{4}\*-\*{7}-\d|Rs\s[\d,]+|PKR\s[\d,]+|£[\d,]+|€[\d,]+|\d{2}-\d{2}-\d{4}|\d{4}-\d{2}-\d{2})/g,
  );
  return parts.map((part, index) =>
    index % 2 === 1 ? (
      <bdi key={index} dir="ltr">{part}</bdi>
    ) : (
      <span key={index}>{part}</span>
    ),
  );
}

function tone(severity: Finding["severity"]): string {
  if (severity === "critical") return "light-red";
  if (severity === "info") return "light-green";
  return "light-amber";
}

export function AuditView({ audit, canDelete }: { audit: AuditPayload; canDelete: boolean }) {
  const { t, prefs } = usePrefs();
  const router = useRouter();
  const lang = prefs.lang;
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [confirming, setConfirming] = useState(false);
  const [voiceEngine, setVoiceEngine] = useState("");
  const band = {
    "not-ready": t.bandNotReady,
    "needs-work": t.bandNeedsWork,
    "nearly-ready": t.bandNearly,
    ready: t.bandReady,
  }[audit.band];
  const flags = audit.findings.filter((finding) => finding.severity !== "info");

  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  function share() {
    const text = `${audit.file.applicantName}\n${audit.score}/100\n${band}\n${window.location.href}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  }

  async function remove() {
    const response = await fetch(`/api/audits/${audit.id}`, { method: "DELETE" });
    if (response.ok) router.push("/");
  }

  return (
    <article className="grid gap-4">
      <p><Link className="btn-line" href="/">{t.backStep}</Link></p>
      <header className="card score-card">
        <p className="text-sm font-bold">{audit.mode === "demo" && audit.engine === "gemini" ? `${t.fictional} · Gemini` : audit.mode === "demo" ? t.fictional : t.liveGemini}</p>
        <h1 className="score-name" dir="ltr">{audit.file.applicantName}</h1>
        <p>{destinationName(audit.file.destination, lang)}</p>
        <p className="text-sm" dir="ltr">{dayMonthYear(audit.asOf)}</p>
        <div className="score-block">
          <p className="score-num" dir="ltr" aria-label={`${audit.score} / 100. ${band}`}>{audit.score}</p>
          <p className="score-band">{band}</p>
        </div>
        <div className="meter mt-3" aria-hidden="true"><span style={{ width: `${audit.score}%` }} /></div>
        <div className="mt-4"><ListenButton lang={lang} onEngine={setVoiceEngine} text={lang === "ur" ? audit.summaryUr : audit.summaryEn} /></div>
      </header>
      {(lang === "ur" ? audit.demoNoteUr : audit.demoNoteEn) && (
        <p className="card">{/GEMINI|API key|کنجی/i.test((lang === "ur" ? audit.demoNoteUr : audit.demoNoteEn) ?? "") ? `${t.fictional}. ${t.step2}` : (lang === "ur" ? isolateLatin(audit.demoNoteUr ?? "") : audit.demoNoteEn)}</p>
      )}
      <section className="card">
        <h2 className="text-2xl font-bold">{t.familyTitle}</h2>
        <div className="urdu mt-3" lang="ur" dir="rtl">
          {audit.summaryUr.split(/\n+/).filter(Boolean).map((line) => (
            <p key={line.slice(0, 24)} className="mb-3"><Mixed text={line} /></p>
          ))}
        </div>
      </section>
      <section>
        <h2 className="text-2xl font-bold">{t.flagsTitle}</h2>
        <ul className="mt-3 grid gap-3">
          {flags.map((finding) => (
            <li key={finding.id} className={`card ${tone(finding.severity)}`}>
              <p className="text-sm font-bold">{finding.severity === "critical" ? t.severityCritical : finding.severity === "minor" ? t.severityMinor : t.severityMajor}</p>
              <h3 className="text-xl font-bold"><Mixed text={lang === "ur" ? finding.titleUr : finding.titleEn} /></h3>
              <p className="mt-2"><Mixed text={lang === "ur" ? finding.detailUr : finding.detailEn} /></p>
              <p className="mt-2 font-bold"><Mixed text={lang === "ur" ? finding.fixUr : finding.fixEn} /></p>
              <div className="mt-3"><ListenButton lang={lang} onEngine={setVoiceEngine} text={lang === "ur" ? `${finding.titleUr}. ${finding.fixUr}` : `${finding.titleEn}. ${finding.fixEn}`} /></div>
            </li>
          ))}
          {flags.length === 0 && <li className="card light-green">{t.clearTitle}</li>}
        </ul>
      </section>
      <section>
        <h2 className="text-2xl font-bold">{t.nextWhat}</h2>
        <ul className="mt-2">
          {audit.checklist.map((item) => (
            <li key={item.id} className="card mt-2">
              <label className="check-row">
                <input className="mt-1 size-6" type="checkbox" checked={Boolean(checked[item.id])} onChange={() => setChecked((current) => ({ ...current, [item.id]: !current[item.id] }))} />
                <span>{lang === "ur" ? isolateLatin(item.ur) : item.en}</span>
              </label>
            </li>
          ))}
        </ul>
      </section>
      {audit.funds && (
        <section className="card">
          <h2 className="text-2xl font-bold">{t.fundsTitle}</h2>
          <p className="mt-2">{lang === "ur" ? isolateLatin(audit.funds.ruleUr) : audit.funds.ruleEn}</p>
          <p className="mt-2" dir="ltr">{t.required}: {formatMoney(audit.funds.currency, audit.funds.required)}</p>
          <p dir="ltr">{t.seasoned}: {rupees(audit.funds.seasonedPkr)}</p>
          <p dir="ltr">{t.closing}: {rupees(audit.funds.closingPkr)}</p>
        </section>
      )}
      <section className="card">
        <h2 className="text-2xl font-bold">{t.estimateTitle}</h2>
        <p className="mt-2">{lang === "ur" ? audit.estimate.noteUr : audit.estimate.noteEn}</p>
        <p className="mt-2 font-bold" dir="ltr">{rupees(audit.estimate.feeLowPkr)} – {rupees(audit.estimate.feeHighPkr)}</p>
      </section>
      <section className="card">
        <h2 className="text-2xl font-bold">{t.letterTitle}</h2>
        <p className="mt-2 text-sm">{t.letterNote}</p>
        <pre className="mt-3 whitespace-pre-wrap" dir="ltr">{audit.coverLetter}</pre>
      </section>
      <div className="flex flex-col gap-3">
        <button className="btn" type="button" onClick={share}>{t.shareWhatsApp}</button>
        <a className="btn" href={`/api/audits/${audit.id}/report`}>{t.downloadReport}</a>
        {canDelete && !confirming && <button className="btn-line" type="button" onClick={() => setConfirming(true)}>{t.deleteAudit}</button>}
        {canDelete && confirming && <button className="btn" type="button" onClick={remove}>{t.confirmDelete}</button>}
      </div>
      <details className="card tech-card">
        <summary className="min-h-12 cursor-pointer font-bold">{t.techDetails}</summary>
        <p className="mt-3 text-sm" dir="ltr">{voiceEngine || t.voiceIdle}</p>
        <p className="mt-3 text-sm">{audit.grounding?.noteEn}</p>
        <ul className="mt-2 text-sm">
          {(audit.grounding?.sources ?? []).map((source) => (
            <li key={source.url}><a className="underline" href={source.url}>{source.title}</a></li>
          ))}
        </ul>
        <div className="mono mt-3" dir="ltr">
          {(audit.usage ?? []).map((call, index) => (
            <div key={`${call.agent}-${index}`} className="usage-row">
              <span><b>{t.usageAgent}</b> {call.agent}</span>
              <span><b>{t.usageModel}</b> {call.model}</span>
              <span><b>{t.usageTokens}</b> {call.totalTokens}</span>
              <span><b>{t.usageTime}</b> {call.latencyMs} ms</span>
            </div>
          ))}
        </div>
        <ol className="mt-3 text-sm">
          {audit.trace.map((step, index) => (
            <li key={`${step.tool}-${index}`} className="border-t border-[var(--line)] py-2">
              {lang === "ur" ? step.titleUr : step.titleEn}: {lang === "ur" ? step.resultSummaryUr : step.resultSummaryEn}
            </li>
          ))}
        </ol>
      </details>
    </article>
  );
}

export function MissingAudit() {
  const { t } = usePrefs();
  return (
    <div role="alert" className="card">
      <h1 className="text-3xl font-bold">{t.missingTitle}</h1>
      <p className="mt-3">{t.missingBody}</p>
      <p className="mt-4"><Link className="btn" href="/">{t.backStep}</Link></p>
    </div>
  );
}
