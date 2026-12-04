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
    <article className="border-t border-[var(--rule)] py-5">
      <p className="kicker">{label}</p>
      <h3 className="display mt-2 text-2xl">{lang === "ur" ? isolateLatin(finding.titleUr) : finding.titleEn}</h3>
      <p className="mt-3 max-w-3xl leading-relaxed">
        {lang === "ur" ? isolateLatin(finding.detailUr) : finding.detailEn}
      </p>
      <p className="mt-3 max-w-3xl border-s-2 border-[var(--brass)] ps-3 font-semibold leading-relaxed">
        {lang === "ur" ? isolateLatin(finding.fixUr) : finding.fixEn}
      </p>
    </article>
  );
}

function UrduBriefing({ text }: { text: string }) {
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
    <section className="border-y border-[var(--ink)] py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 className="display text-4xl">{t.familyTitle}</h2>
        <button type="button" className="btn-ink" onClick={play} aria-pressed={playing}>
          {playing ? t.stopAudio : t.playUrdu}
        </button>
      </div>
      {note && <p className="mt-3 text-sm text-[var(--quiet)]">{note}</p>}
      <p className="mt-6 max-w-3xl font-[family-name:var(--font-urdu)] text-xl leading-loose" lang="ur" dir="rtl">
        {isolateLatin(text)}
      </p>
    </section>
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
  const engineLabel = audit.engine === "gemini" ? t.liveGemini : t.fallbackDemo;
  const funds = audit.funds;

  async function copyLetter() {
    await navigator.clipboard.writeText(audit.coverLetter);
    setCopied(true);
  }

  return (
    <article>
      <p>
        <Link href="/" className="btn-line">
          {t.back}
        </Link>
      </p>
      <header className="mt-8 border-b border-[var(--ink)] pb-8">
        <p className="kicker">
          {engineLabel}
          {audit.mode === "demo" ? ` · ${t.fictional}` : ""}
        </p>
        <h1 className="display mt-3 text-[clamp(2.8rem,7vw,5rem)]" dir="ltr">
          {audit.file.applicantName}
        </h1>
        <p className="mt-3 text-lg">{destinationName(audit.file.destination, lang)}</p>
        <p className="mt-1 text-sm text-[var(--quiet)]">
          {t.checkedOn} {formatLong(audit.asOf)}
        </p>
        {(lang === "ur" ? audit.demoNoteUr : audit.demoNoteEn) && (
          <p className="mt-5 max-w-3xl border-s-2 border-[var(--brass)] ps-3 leading-relaxed">
            {lang === "ur" ? isolateLatin(audit.demoNoteUr ?? "") : audit.demoNoteEn}
          </p>
        )}
        <div className="mt-8 flex items-end gap-6">
          <p className="display text-[6rem] leading-none text-[var(--brass)]" aria-label={`${audit.score} / 100. ${band}`}>
            {audit.score}
          </p>
          <div className="pb-2">
            <p className="display text-3xl">{band}</p>
            <p className="text-sm text-[var(--quiet)]" dir="ltr">
              / 100
            </p>
          </div>
        </div>
      </header>

      <div className="mt-10">
        <UrduBriefing text={audit.summaryUr} />
      </div>

      <section className="mt-10" aria-label={t.flagsTitle}>
        <h2 className="display text-4xl">{t.flagsTitle}</h2>
        <div className="mt-2">
          {flags.length === 0 && <p className="border-t border-[var(--ink)] py-5">{t.clearTitle}</p>}
          {flags.map((finding) => (
            <FindingRow key={finding.id} finding={finding} lang={lang} />
          ))}
        </div>
      </section>

      {funds && (
        <section className="mt-12">
          <h2 className="display text-4xl">{t.fundsTitle}</h2>
          <p className="mt-3 max-w-3xl leading-relaxed">{lang === "ur" ? isolateLatin(funds.ruleUr) : funds.ruleEn}</p>
          <table className="mt-5 w-full border-t border-[var(--ink)] text-left">
            <tbody>
              {[
                [t.required, formatMoney(funds.currency, funds.required)],
                [t.seasoned, `${formatMoney(funds.currency, funds.seasonedForeign)} · ${formatPkr(funds.seasonedPkr)}`],
                [t.closing, `${formatMoney(funds.currency, funds.closingForeign)} · ${formatPkr(funds.closingPkr)}`],
              ].map(([label, value]) => (
                <tr key={label} className="border-b border-[var(--rule)]">
                  <th scope="row" className="py-3 pe-4 font-semibold">
                    {label}
                  </th>
                  <td className="py-3 text-end" dir="ltr">
                    {value}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-sm text-[var(--quiet)]" dir="ltr">
            {funds.fxLabel}
          </p>
        </section>
      )}

      {clear.length > 0 && (
        <section className="mt-12">
          <h2 className="display text-4xl">{t.clearTitle}</h2>
          {clear.map((finding) => (
            <FindingRow key={finding.id} finding={finding} lang={lang} />
          ))}
        </section>
      )}

      {audit.consistency && audit.consistency.pairs.length > 0 && (
        <section className="mt-12">
          <h2 className="display text-4xl">{t.consistencyTitle}</h2>
          <ul className="mt-3 border-t border-[var(--ink)]">
            {audit.consistency.pairs.map((pair) => (
              <li
                key={`${pair.field}-${pair.left}-${pair.right}-${pair.rightSource}`}
                className="border-b border-[var(--rule)] py-3"
                dir="ltr"
              >
                <span className="font-semibold">{pair.field}</span> · {pair.leftSource} “{pair.left}” / {pair.rightSource} “{pair.right}”
                <span className="mt-1 block text-sm text-[var(--quiet)]">
                  Levenshtein {pair.distance} · similarity {Math.round(pair.similarity * 100)}%
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-12">
        <h2 className="display text-4xl">{t.checklistTitle}</h2>
        <ul className="mt-3 border-t border-[var(--ink)]">
          {audit.checklist.map((item) => (
            <li key={item.id} className="border-b border-[var(--rule)]">
              <label className="flex min-h-12 items-start gap-3 py-3">
                <input
                  type="checkbox"
                  className="mt-1 size-5 accent-[var(--green)]"
                  checked={Boolean(checked[item.id])}
                  onChange={() => setChecked((current) => ({ ...current, [item.id]: !current[item.id] }))}
                />
                <span className="leading-relaxed">{lang === "ur" ? isolateLatin(item.ur) : item.en}</span>
              </label>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="display text-4xl">{t.letterTitle}</h2>
          <button type="button" className="btn-line" onClick={copyLetter}>
            {copied ? t.copied : t.copyLetter}
          </button>
        </div>
        <p className="mt-3 text-sm text-[var(--quiet)]">{t.letterNote}</p>
        <pre className="mt-4 max-w-3xl whitespace-pre-wrap font-sans text-base leading-relaxed" dir="ltr">
          {audit.coverLetter}
        </pre>
      </section>

      <section className="mt-12">
        <h2 className="display text-4xl">{t.documentsTitle}</h2>
        <ul className="mt-3 border-t border-[var(--ink)]">
          {audit.documents.map((doc) => (
            <li key={doc.sha256 + doc.name} className="border-b border-[var(--rule)] py-3" dir="ltr">
              <span className="font-semibold">{doc.name}</span>
              <span className="mt-1 block text-sm text-[var(--quiet)]">
                {doc.storage} · {doc.bytes.toLocaleString("en-GB")} bytes · {doc.sha256.slice(0, 12)}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12" id="trace">
        <h2 className="display text-4xl">{t.traceTitle}</h2>
        <p className="mt-3 max-w-3xl leading-relaxed text-[var(--quiet)]">{t.traceIntro}</p>
        <ol className="recorder mt-4">
          {audit.trace.map((step, index) => (
            <li key={`${step.tool}-${index}`}>
              <details>
                <summary>
                  <span className="break-words font-medium" dir="ltr">
                    {String(index + 1).padStart(2, "0")} {step.tool.replaceAll("_", "_\u200b")}
                  </span>
                  <span className="text-sm text-[var(--quiet)]">
                    {invoked[step.invokedBy]} · {step.durationMs} ms
                    {step.ok ? "" : " · failed"}
                  </span>
                  <span>{lang === "ur" ? isolateLatin(step.resultSummaryUr) : step.resultSummaryEn}</span>
                  <span className="text-sm font-semibold uppercase tracking-wide text-[var(--brass)]">Log</span>
                </summary>
                <pre dir="ltr">{JSON.stringify({ args: step.args, detail: step.detail, findingIds: step.findingIds }, null, 2)}</pre>
              </details>
            </li>
          ))}
        </ol>
      </section>
    </article>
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
  if (audit === undefined) {
    return (
      <p role="status" className="border-t border-[var(--ink)] py-8 text-lg">
        {t.opening}
      </p>
    );
  }
  return (
    <div role="alert" className="border-t border-[var(--bad)] pt-8">
      <h1 className="display text-4xl">{t.missingTitle}</h1>
      <p className="mt-3 max-w-xl leading-relaxed">{t.missingBody}</p>
      <p className="mt-6">
        <Link className="btn-line" href="/">
          {t.back}
        </Link>
      </p>
    </div>
  );
}
