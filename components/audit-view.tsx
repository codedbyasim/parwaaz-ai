"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePrefs } from "@/components/prefs";
import {
  destinationName,
  formatLong,
  formatMoney,
  formatPkr,
  isolateLatin,
  type AuditPayload,
  type Finding,
  type Severity,
} from "@/lib/domain";

const SEVERITY_CLASS: Record<Severity, string> = {
  critical: "bg-[#7f1029] text-white",
  major: "bg-[#9a3412] text-white",
  minor: "bg-[#5c3b00] text-white",
  info: "bg-[#123532] text-white",
};

function ScoreRing({ score, label }: { score: number; label: string }) {
  const radius = 68;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - score / 100);
  return (
    <svg viewBox="0 0 180 180" className="size-44" role="img" aria-label={label}>
      <circle cx="90" cy="90" r={radius} fill="none" stroke="var(--line)" strokeWidth="14" />
      <circle
        cx="90"
        cy="90"
        r={radius}
        fill="none"
        stroke="currentColor"
        strokeWidth="14"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        transform="rotate(-90 90 90)"
      />
      <text x="90" y="96" textAnchor="middle" fontSize="42" fontWeight="700" fill="currentColor">
        {score}
      </text>
    </svg>
  );
}

function FindingCard({ finding, lang }: { finding: Finding; lang: "en" | "ur" }) {
  const { t } = usePrefs();
  const label = {
    critical: t.severityCritical,
    major: t.severityMajor,
    minor: t.severityMinor,
    info: t.severityInfo,
  }[finding.severity];
  return (
    <article className="rounded-2xl border-2 border-[#cbbba4] bg-[#fffdf8] p-4">
      <p className={`inline-flex min-h-8 items-center rounded-full px-3 text-sm font-bold ${SEVERITY_CLASS[finding.severity]}`}>
        {label}
      </p>
      <h3 className="mt-2 text-xl font-bold">{lang === "ur" ? isolateLatin(finding.titleUr) : finding.titleEn}</h3>
      <p className="mt-2 leading-relaxed">{lang === "ur" ? isolateLatin(finding.detailUr) : finding.detailEn}</p>
      <p className="mt-3 border-s-4 border-[#9a3412] ps-3 font-bold leading-relaxed">
        {lang === "ur" ? isolateLatin(finding.fixUr) : finding.fixEn}
      </p>
    </article>
  );
}

function UrduAudio({ text }: { text: string }) {
  const { t } = usePrefs();
  const [note, setNote] = useState("");
  const [playing, setPlaying] = useState(false);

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
    if (voices.length && !urdu) setNote(t.noUrduVoice);
    else setNote(t.audioBrowser);
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(value);
    utterance.lang = urdu?.lang ?? "ur-PK";
    if (urdu) utterance.voice = urdu;
    utterance.rate = 0.92;
    utterance.onend = () => setPlaying(false);
    window.speechSynthesis.speak(utterance);
  }

  return (
    <div data-audio className="rounded-3xl border-2 border-[#123532] bg-[#123532] p-5 text-[#fffaf3]">
      <button
        type="button"
        className="min-h-14 w-full rounded-2xl bg-[#f0c27a] px-4 py-3 text-lg font-bold text-[#1a140e]"
        onClick={play}
      >
        {playing ? t.stopAudio : t.playUrdu}
      </button>
      {note && <p className="mt-3 text-sm">{note}</p>}
      <p className="mt-4 font-[family-name:var(--font-urdu)] text-xl leading-loose" lang="ur" dir="rtl">
        {isolateLatin(text)}
      </p>
    </div>
  );
}

export function AuditView({ audit }: { audit: AuditPayload }) {
  const { t, prefs } = usePrefs();
  const lang = prefs.lang;
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [copied, setCopied] = useState(false);
  const flags = audit.findings.filter((finding) => finding.severity !== "info");
  const clear = audit.findings.filter((finding) => finding.severity === "info");
  const band = {
    "not-ready": t.bandNotReady,
    "needs-work": t.bandNeedsWork,
    "nearly-ready": t.bandNearly,
    ready: t.bandReady,
  }[audit.band];
  const invoked = useMemo(
    () => ({
      gemini: t.invokedGemini,
      runtime: t.invokedRuntime,
      "demo-fixture": t.invokedFixture,
    }),
    [t],
  );

  async function copyLetter() {
    await navigator.clipboard.writeText(audit.coverLetter);
    setCopied(true);
  }

  const funds = audit.funds;
  const max = funds ? Math.max(funds.required, funds.closingForeign, 1) : 1;

  return (
    <div className="flex flex-col gap-6">
      <p>
        <Link href="/" className="font-bold underline">
          {t.back}
        </Link>
      </p>
      <header className="rounded-3xl border-2 border-[#cbbba4] bg-[#fffdf8] p-5">
        <p className="text-sm font-bold text-[#9a3412]">
          {audit.mode === "demo" ? t.fictional : lang === "ur" ? "لائیو جائزہ" : "Live audit"} ·{" "}
          {audit.engine === "gemini" ? "Gemini" : lang === "ur" ? "ڈیمو رن ٹائم" : "Demo runtime"}
        </p>
        <h1 className="mt-1 text-4xl font-bold" dir="ltr">
          {audit.file.applicantName}
        </h1>
        <p className="mt-1 text-lg">{destinationName(audit.file.destination, lang)}</p>
        <p className="mt-1 text-sm">
          {t.checkedOn} {formatLong(audit.asOf)}
        </p>
        {(lang === "ur" ? audit.demoNoteUr : audit.demoNoteEn) && (
          <p className="mt-3 rounded-2xl bg-[#efe6d6] p-3 leading-relaxed">
            {lang === "ur" ? isolateLatin(audit.demoNoteUr ?? "") : audit.demoNoteEn}
          </p>
        )}
        <div
          className={`mt-4 flex items-center gap-4 ${
            audit.score >= 85 ? "text-[#14532d]" : audit.score >= 40 ? "text-[#9a3412]" : "text-[#9f1239]"
          }`}
        >
          <ScoreRing score={audit.score} label={`${audit.score} / 100. ${band}`} />
          <div>
            <p className="text-3xl font-bold text-[#1a140e]">{band}</p>
            <p className="text-[#1a140e]" dir="ltr">
              {audit.score} / 100
            </p>
          </div>
        </div>
      </header>

      <UrduAudio text={audit.summaryUr} />

      <section aria-label={t.flagsTitle}>
        <h2 className="text-2xl font-bold">{t.flagsTitle}</h2>
        <div className="mt-3 flex flex-col gap-3">
          {flags.length === 0 && <p>{t.clearTitle}</p>}
          {flags.map((finding) => (
            <FindingCard key={finding.id} finding={finding} lang={lang} />
          ))}
        </div>
      </section>

      {funds && (
        <section className="rounded-3xl border-2 border-[#cbbba4] bg-[#fffdf8] p-5">
          <h2 className="text-2xl font-bold">{t.fundsTitle}</h2>
          <p className="mt-2 leading-relaxed">{lang === "ur" ? isolateLatin(funds.ruleUr) : funds.ruleEn}</p>
          <div className="mt-4 flex flex-col gap-4">
            <Meter label={t.required} value={funds.required} max={max} text={formatMoney(funds.currency, funds.required)} />
            <Meter
              label={t.seasoned}
              value={funds.seasonedForeign}
              max={max}
              text={`${formatMoney(funds.currency, funds.seasonedForeign)} · ${formatPkr(funds.seasonedPkr)}`}
            />
            <Meter
              label={t.closing}
              value={funds.closingForeign}
              max={max}
              text={`${formatMoney(funds.currency, funds.closingForeign)} · ${formatPkr(funds.closingPkr)}`}
            />
          </div>
          <p className="mt-3 text-sm" dir="ltr">
            {funds.fxLabel}
          </p>
        </section>
      )}

      {clear.length > 0 && (
        <section>
          <h2 className="text-2xl font-bold">{t.clearTitle}</h2>
          <div className="mt-3 flex flex-col gap-3">
            {clear.map((finding) => (
              <FindingCard key={finding.id} finding={finding} lang={lang} />
            ))}
          </div>
        </section>
      )}

      {audit.consistency && audit.consistency.pairs.length > 0 && (
        <section>
          <h2 className="text-2xl font-bold">{t.consistencyTitle}</h2>
          <ul className="mt-3 flex flex-col gap-2">
            {audit.consistency.pairs.map((pair) => (
              <li key={`${pair.field}-${pair.left}-${pair.right}-${pair.rightSource}`} className="rounded-2xl bg-[#fffdf8] p-3" dir="ltr">
                <span className="font-bold">{pair.field}</span> · {pair.leftSource} “{pair.left}” / {pair.rightSource} “{pair.right}”
                <span className="mt-1 block text-sm">
                  Levenshtein {pair.distance} · similarity {Math.round(pair.similarity * 100)}%
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2 className="text-2xl font-bold">{t.checklistTitle}</h2>
        <ul className="mt-3 flex flex-col gap-2">
          {audit.checklist.map((item) => (
            <li key={item.id} className="rounded-2xl bg-[#fffdf8] p-3">
              <label className="flex min-h-12 items-start gap-3">
                <input
                  type="checkbox"
                  className="mt-1 size-6"
                  checked={Boolean(checked[item.id])}
                  onChange={() => setChecked((current) => ({ ...current, [item.id]: !current[item.id] }))}
                />
                <span className="leading-relaxed">{lang === "ur" ? isolateLatin(item.ur) : item.en}</span>
              </label>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-bold">{t.letterTitle}</h2>
          <button type="button" className="min-h-12 rounded-xl border-2 border-[#123532] px-4 font-bold" onClick={copyLetter}>
            {copied ? t.copied : t.copyLetter}
          </button>
        </div>
        <p className="mt-2">{t.letterNote}</p>
        <pre className="mt-3 overflow-x-auto whitespace-pre-wrap rounded-2xl border-2 border-[#cbbba4] bg-[#fffdf8] p-4 font-sans text-base leading-relaxed" dir="ltr">
          {audit.coverLetter}
        </pre>
      </section>

      <section>
        <h2 className="text-2xl font-bold">{t.documentsTitle}</h2>
        <ul className="mt-3 flex flex-col gap-2">
          {audit.documents.map((doc) => (
            <li key={doc.sha256 + doc.name} className="rounded-2xl bg-[#fffdf8] px-4 py-3" dir="ltr">
              <span className="font-bold">{doc.name}</span>
              <span className="mt-1 block text-sm">
                {doc.storage} · {doc.bytes.toLocaleString("en-GB")} bytes · {doc.sha256.slice(0, 12)}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="text-2xl font-bold">{t.traceTitle}</h2>
        <p className="mt-2 leading-relaxed">{t.traceIntro}</p>
        <ol className="mt-3 flex flex-col gap-3">
          {audit.trace.map((step, index) => (
            <li key={`${step.tool}-${index}`} className="rounded-2xl border-2 border-[#123532] bg-[#fffdf8]">
              <details>
                <summary className="min-h-12 cursor-pointer list-none px-4 py-3">
                  <span className="font-bold break-words" dir="ltr">
                    {index + 1}. {step.tool.replaceAll("_", "_\u200b")}
                  </span>
                  <span className="mt-1 block text-sm font-bold">{invoked[step.invokedBy]} · {step.durationMs} ms</span>
                  <span className="mt-1 block [overflow-wrap:anywhere]">
                    {lang === "ur" ? isolateLatin(step.resultSummaryUr) : step.resultSummaryEn}
                  </span>
                </summary>
                <pre className="overflow-x-auto border-t border-[#cbbba4] p-4 text-sm leading-relaxed" dir="ltr">
                  {JSON.stringify({ args: step.args, detail: step.detail, findingIds: step.findingIds }, null, 2)}
                </pre>
              </details>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

function Meter({ label, value, max, text }: { label: string; value: number; max: number; text: string }) {
  const width = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div>
      <div className="mb-1 flex flex-wrap justify-between gap-2">
        <span className="font-bold">{label}</span>
        <span dir="ltr">{text}</span>
      </div>
      <div className="h-4 border-2 border-[#1a140e] bg-white" role="img" aria-label={`${label}: ${text}`}>
        <div className="h-full bg-[#123532]" style={{ width: `${width}%` }} />
      </div>
    </div>
  );
}

export function MissingAudit({ id }: { id: string }) {
  const { t } = usePrefs();
  const [audit, setAudit] = useState<AuditPayload | null | undefined>(undefined);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(`parwaaz-audit-${id}`);
      setAudit(raw ? (JSON.parse(raw) as AuditPayload) : null);
    } catch {
      setAudit(null);
    }
  }, [id]);

  if (audit) return <AuditView audit={audit} />;
  if (audit === undefined) return <p>{t.opening}</p>;
  return (
    <div className="rounded-3xl border-2 border-[#9f1239] bg-[#fffdf8] p-5">
      <h1 className="text-3xl font-bold">{t.missingTitle}</h1>
      <p className="mt-3">{t.missingBody}</p>
      <p className="mt-4">
        <Link className="font-bold underline" href="/">
          {t.back}
        </Link>
      </p>
    </div>
  );
}
