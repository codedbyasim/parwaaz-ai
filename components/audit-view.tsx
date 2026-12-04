"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertOctagon,
  AlertTriangle,
  ArrowLeft,
  Award,
  Banknote,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Cpu,
  Download,
  FileText,
  Info,
  ListChecks,
  Loader2,
  Share2,
  Square,
  Trash2,
  Users,
  Volume2,
} from "lucide-react";
import { usePrefs } from "@/components/prefs";
import { dayMonthYear, rupees } from "@/lib/display";
import {
  destinationName,
  formatMoney,
  isolateLatin,
  type AuditPayload,
  type Finding,
  type ScoreBand,
} from "@/lib/domain";

let activeAudio: HTMLAudioElement | null = null;
let activeUrl: string | null = null;
let activeStop: (() => void) | null = null;

function stopActiveAudio() {
  if (activeAudio) {
    activeAudio.onended = null;
    activeAudio.onerror = null;
    activeAudio.pause();
    activeAudio.currentTime = 0;
    activeAudio = null;
  }
  if (activeUrl) {
    URL.revokeObjectURL(activeUrl);
    activeUrl = null;
  }
  if (activeStop) {
    const stopCallback = activeStop;
    activeStop = null;
    stopCallback();
  }
  if (typeof window !== "undefined") {
    window.speechSynthesis?.cancel();
  }
}

function speakLocal(value: string, lang: "ur" | "en", onEnd: () => void): boolean {
  if (typeof window === "undefined" || !window.speechSynthesis) return false;
  const voices = window.speechSynthesis.getVoices();
  const wanted = lang === "en" ? "en" : "ur";
  const match = voices.find((voice) => voice.lang.toLowerCase().startsWith(wanted));
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(value);
  utterance.lang = match?.lang ?? (lang === "en" ? "en-IN" : "ur-IN");
  if (match) utterance.voice = match;
  utterance.rate = 0.92;
  utterance.onend = onEnd;
  utterance.onerror = onEnd;
  window.speechSynthesis.speak(utterance);
  return true;
}

function ListenButton({
  text,
  lang,
  onEngine,
}: {
  text: string;
  lang: "ur" | "en";
  onEngine: (engine: string) => void;
}) {
  const { t, prefs } = usePrefs();
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [note, setNote] = useState("");

  function browserVoice(myStop: () => void, isCancelled: () => boolean) {
    if (isCancelled()) return;
    activeStop = myStop;
    setLoading(false);
    const started = speakLocal(text, lang, () => {
      if (activeStop === myStop) {
        activeStop = null;
      }
      setPlaying(false);
    });
    if (!started) {
      if (activeStop === myStop) {
        activeStop = null;
      }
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
      stopActiveAudio();
      return;
    }

    stopActiveAudio();

    let cancelled = false;
    const myStop = () => {
      cancelled = true;
      setLoading(false);
      setPlaying(false);
    };
    activeStop = myStop;
    setPlaying(true);
    setLoading(true);
    setNote("");

    try {
      const response = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, lang }),
      });
      if (cancelled || activeStop !== myStop) return;

      const type = response.headers.get("content-type") ?? "";
      if (type.includes("audio")) {
        const voice = response.headers.get("x-parwaaz-voice") ?? "";
        const label = voice && prefs.lang !== "ur" ? `${t.audioCloud}, ${voice}` : t.audioCloud;
        const blob = await response.blob();
        if (cancelled || activeStop !== myStop) return;

        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        activeAudio = audio;
        activeUrl = url;

        audio.onended = () => {
          stopActiveAudio();
        };
        audio.onerror = () => {
          if (activeAudio === audio) {
            activeAudio.onended = null;
            activeAudio.onerror = null;
            activeAudio = null;
          }
          if (activeUrl === url) {
            URL.revokeObjectURL(url);
            activeUrl = null;
          }
          if (!cancelled) {
            browserVoice(myStop, () => cancelled);
          }
        };

        setLoading(false);
        setNote(label);
        onEngine(label);
        try {
          await audio.play();
        } catch {
          if (!cancelled && activeStop === myStop) {
            if (activeAudio === audio) {
              activeAudio.onended = null;
              activeAudio.onerror = null;
              activeAudio = null;
            }
            if (activeUrl === url) {
              URL.revokeObjectURL(url);
              activeUrl = null;
            }
            browserVoice(myStop, () => cancelled);
          }
        }
        return;
      }

      browserVoice(myStop, () => cancelled);
    } catch {
      if (!cancelled && activeStop === myStop) {
        browserVoice(myStop, () => cancelled);
      }
    }
  }

  return (
    <span className="inline-flex flex-col items-start">
      <button type="button" className="btn" onClick={play} aria-pressed={playing}>
        {loading ? (
          <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden="true" />
        ) : playing ? (
          <Square className="size-4 shrink-0" aria-hidden="true" />
        ) : (
          <Volume2 className="size-4 shrink-0" aria-hidden="true" />
        )}
        <span>{loading ? t.loadingAudio : playing ? t.stopAudio : t.suniye}</span>
      </button>
      <span className={note ? "mt-1.5 block text-sm text-[var(--quiet)]" : "sr-only"} aria-live="polite">
        {note}
      </span>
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

function maskSensitive(text: string): string {
  return text
    .replace(/\b\d{5}-\d{7}-\d\b/g, "*****-*******-*")
    .replace(/\b\d{12,19}\b/g, "****");
}

function Mixed({ text }: { text: string }) {
  const parts = humanize(text).split(
    /(\d{5}-\d{7}-\d|\d{4}\*-\*{7}-\d|Rs\s[\d,]+|PKR\s[\d,]+|CAD\s[\d,]+|USD\s[\d,]+|AUD\s[\d,]+|AED\s[\d,]+|£[\d,]+|€[\d,]+|\$[\d,]+|\d{2}-\d{2}-\d{4}|\d{4}-\d{2}-\d{2})/g,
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

function SeverityBadge({ severity, label }: { severity: Finding["severity"]; label: string }) {
  const Icon =
    severity === "critical"
      ? AlertOctagon
      : severity === "major"
        ? AlertTriangle
        : severity === "info"
          ? CheckCircle2
          : Info;
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-bold">
      <Icon className="size-4 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

const BAND_PILL_TONE: Record<ScoreBand, string> = {
  "not-ready": "light-red",
  "needs-work": "light-amber",
  "nearly-ready": "light-green",
  ready: "light-green",
};

export function AuditView({ audit, canDelete }: { audit: AuditPayload; canDelete: boolean }) {
  const { t, prefs } = usePrefs();
  const router = useRouter();
  const lang = prefs.lang;
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [confirming, setConfirming] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [voiceEngine, setVoiceEngine] = useState("");
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const band = {
    "not-ready": t.bandNotReady,
    "needs-work": t.bandNeedsWork,
    "nearly-ready": t.bandNearly,
    ready: t.bandReady,
  }[audit.band];
  const flags = audit.findings.filter((finding) => finding.severity !== "info");

  useEffect(() => {
    return () => {
      stopActiveAudio();
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  function share() {
    const dest = destinationName(audit.file.destination, lang);
    const topFlags = flags
      .slice(0, 3)
      .map((finding) => `- ${maskSensitive(lang === "ur" ? finding.titleUr : finding.titleEn)}`)
      .join("\n");
    const tail = audit.visibility === "public" ? window.location.href : t.privateShareNote;
    const lines = [
      audit.file.applicantName,
      dest,
      `${audit.score}/100 · ${band}`,
      topFlags,
      tail,
    ].filter(Boolean);
    window.open(`https://wa.me/?text=${encodeURIComponent(lines.join("\n"))}`, "_blank", "noopener,noreferrer");
  }

  async function copyCoverLetter() {
    try {
      await navigator.clipboard.writeText(audit.coverLetter);
      setCopied(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  async function remove() {
    setDeleteError("");
    try {
      const response = await fetch(`/api/audits/${audit.id}`, { method: "DELETE" });
      if (response.ok) {
        router.push("/");
        return;
      }
      setDeleteError(t.failed);
    } catch {
      setDeleteError(t.failed);
    }
  }

  return (
    <article className="grid gap-4">
      <p>
        <Link className="btn-line" href="/">
          <ArrowLeft className="size-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
          <span>{t.backStep}</span>
        </Link>
      </p>
      <header className="card score-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="badge-pill">
            <Award className="size-4 shrink-0" aria-hidden="true" />
            <span>
              {audit.mode === "demo" && audit.engine === "gemini"
                ? `${t.fictional} · ${t.liveGemini}`
                : audit.mode === "demo"
                  ? t.fictional
                  : t.liveGemini}
            </span>
          </p>
          <p className="inline-flex items-center gap-1.5 text-sm text-[var(--quiet)]" dir="ltr">
            <Calendar className="size-4 shrink-0" aria-hidden="true" />
            <span>{dayMonthYear(audit.asOf)}</span>
          </p>
        </div>
        <h1 className="score-name"><bdi dir="auto">{audit.file.applicantName}</bdi></h1>
        <p className="mt-1 font-bold text-[var(--quiet)]">{destinationName(audit.file.destination, lang)}</p>
        <div className="score-block">
          <div className="flex flex-wrap items-baseline gap-3">
            <p className="score-num" dir="ltr" aria-label={`${audit.score} / 100. ${band}`}>
              <span>{audit.score}</span>{" "}
              <span className="text-xl text-[var(--quiet)]">/ 100</span>
            </p>
            <span className={`score-pill ${BAND_PILL_TONE[audit.band]}`}>{band}</span>
          </div>
        </div>
        <progress
          className={`meter-bar meter-${audit.band} mt-3`}
          value={audit.score}
          max={100}
          aria-hidden="true"
        />
        <div className="mt-4">
          <ListenButton
            lang={lang}
            onEngine={setVoiceEngine}
            text={lang === "ur" ? audit.summaryUr : audit.summaryEn}
          />
        </div>
      </header>

      {(lang === "ur" ? audit.demoNoteUr : audit.demoNoteEn) ? (
        <p className="card">
          {/GEMINI|API key|کنجی/i.test((lang === "ur" ? audit.demoNoteUr : audit.demoNoteEn) ?? "")
            ? `${t.fictional}. ${t.step2}`
            : lang === "ur"
              ? isolateLatin(audit.demoNoteUr ?? "")
              : audit.demoNoteEn}
        </p>
      ) : null}

      <section className="card">
        <h2 className="flex items-center gap-2 text-2xl font-bold">
          <Users className="size-5 shrink-0 text-[var(--green)]" aria-hidden="true" />
          <span>{t.familyTitle}</span>
        </h2>
        <div
          className={lang === "ur" ? "urdu mt-3" : "mt-3"}
          lang={lang}
          dir={lang === "ur" ? "rtl" : "ltr"}
        >
          {(lang === "ur" ? audit.summaryUr : audit.summaryEn)
            .split(/\n+/)
            .filter(Boolean)
            .map((line, index) => (
              <p key={`${lang}-${index}-${line.slice(0, 24)}`} className="mb-3">
                <Mixed text={line} />
              </p>
            ))}
        </div>
        <div className="mt-3">
          <ListenButton
            lang={lang}
            onEngine={setVoiceEngine}
            text={lang === "ur" ? audit.summaryUr : audit.summaryEn}
          />
        </div>
      </section>

      <section>
        <h2 className="text-2xl font-bold">{t.flagsTitle}</h2>
        <ul className="mt-3 grid gap-3">
          {flags.map((finding) => {
            const severityLabel =
              finding.severity === "critical"
                ? t.severityCritical
                : finding.severity === "minor"
                  ? t.severityMinor
                  : t.severityMajor;
            return (
              <li key={finding.id} className={`card ${tone(finding.severity)}`}>
                <SeverityBadge severity={finding.severity} label={severityLabel} />
                <h3 className="mt-1 text-xl font-bold">
                  <Mixed text={lang === "ur" ? finding.titleUr : finding.titleEn} />
                </h3>
                <p className="mt-2">
                  <Mixed text={lang === "ur" ? finding.detailUr : finding.detailEn} />
                </p>
                <p className="mt-2 font-bold">
                  <Mixed text={lang === "ur" ? finding.fixUr : finding.fixEn} />
                </p>
                <div className="mt-3">
                  <ListenButton
                    lang={lang}
                    onEngine={setVoiceEngine}
                    text={lang === "ur" ? `${finding.titleUr}. ${finding.fixUr}` : `${finding.titleEn}. ${finding.fixEn}`}
                  />
                </div>
              </li>
            );
          })}
          {flags.length === 0 ? (
            <li className="card light-green flex items-center gap-2 font-bold">
              <CheckCircle2 className="size-5 shrink-0 text-[var(--green)]" aria-hidden="true" />
              <span>{t.clearTitle}</span>
            </li>
          ) : null}
        </ul>
      </section>

      <section>
        <h2 className="flex items-center gap-2 text-2xl font-bold">
          <ListChecks className="size-5 shrink-0 text-[var(--green)]" aria-hidden="true" />
          <span>{t.nextWhat}</span>
        </h2>
        <ul className="mt-2">
          {audit.checklist.map((item) => (
            <li key={item.id} className="card mt-2">
              <label className="check-row">
                <input
                  className="mt-1 size-6 shrink-0"
                  type="checkbox"
                  checked={Boolean(checked[item.id])}
                  onChange={() =>
                    setChecked((current) => ({ ...current, [item.id]: !current[item.id] }))
                  }
                />
                <span>{lang === "ur" ? isolateLatin(item.ur) : item.en}</span>
              </label>
            </li>
          ))}
        </ul>
      </section>

      {audit.funds ? (
        <section className="card">
          <h2 className="flex items-center gap-2 text-2xl font-bold">
            <Banknote className="size-5 shrink-0 text-[var(--green)]" aria-hidden="true" />
            <span>{t.fundsTitle}</span>
          </h2>
          <p className="mt-2">{lang === "ur" ? isolateLatin(audit.funds.ruleUr) : audit.funds.ruleEn}</p>
          <p className="mt-2">{t.required}: <bdi dir="ltr">{formatMoney(audit.funds.currency, audit.funds.required)}</bdi></p>
          <p>{t.seasoned}: <bdi dir="ltr">{rupees(audit.funds.seasonedPkr)}</bdi></p>
          <p>{t.closing}: <bdi dir="ltr">{rupees(audit.funds.closingPkr)}</bdi></p>
        </section>
      ) : null}

      <section className="card">
        <h2 className="flex items-center gap-2 text-2xl font-bold">
          <Clock className="size-5 shrink-0 text-[var(--green)]" aria-hidden="true" />
          <span>{t.estimateTitle}</span>
        </h2>
        <p className="mt-2">{lang === "ur" ? audit.estimate.noteUr : audit.estimate.noteEn}</p>
        <p className="mt-2 font-bold" dir="ltr">
          {rupees(audit.estimate.feeLowPkr)} – {rupees(audit.estimate.feeHighPkr)}
        </p>
      </section>

      <section className="card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-2xl font-bold">
            <FileText className="size-5 shrink-0 text-[var(--green)]" aria-hidden="true" />
            <span>{t.letterTitle}</span>
          </h2>
          <button type="button" className="chip" onClick={() => void copyCoverLetter()}>
            {copied ? (
              <Check className="size-4 shrink-0 text-[var(--green)]" aria-hidden="true" />
            ) : (
              <Copy className="size-4 shrink-0" aria-hidden="true" />
            )}
            <span>{copied ? t.copied : t.copyLetter}</span>
          </button>
        </div>
        <p className="mt-2 text-sm text-[var(--quiet)]">{t.letterNote}</p>
        <pre className="mt-3 whitespace-pre-wrap rounded-xl border border-[var(--line)] bg-[var(--paper)] p-3 text-sm" dir="ltr">
          {audit.coverLetter}
        </pre>
      </section>

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <button className="btn" type="button" onClick={share}>
          <Share2 className="size-4 shrink-0" aria-hidden="true" />
          <span>{t.shareWhatsApp}</span>
        </button>
        <a className="btn" href={`/api/audits/${audit.id}/report`}>
          <Download className="size-4 shrink-0" aria-hidden="true" />
          <span>{t.downloadReport}</span>
        </a>
        {canDelete && !confirming ? (
          <button className="btn-line" type="button" onClick={() => setConfirming(true)}>
            <Trash2 className="size-4 shrink-0" aria-hidden="true" />
            <span>{t.deleteAudit}</span>
          </button>
        ) : null}
        {canDelete && confirming ? (
          <>
            <button className="btn" type="button" onClick={() => void remove()}>
              <Trash2 className="size-4 shrink-0" aria-hidden="true" />
              <span>{t.confirmDelete}</span>
            </button>
            <button
              className="btn-line"
              type="button"
              onClick={() => {
                setConfirming(false);
                setDeleteError("");
              }}
            >
              <span>{t.cancelDelete}</span>
            </button>
          </>
        ) : null}
      </div>
      {deleteError ? <p role="alert" className="alert">{deleteError}</p> : null}

      <details className="card tech-card">
        <summary className="flex min-h-12 cursor-pointer items-center gap-2 font-bold">
          <Cpu className="size-4 shrink-0 text-[var(--green)]" aria-hidden="true" />
          <span>{t.techDetails}</span>
        </summary>
        <p className="mt-3 text-sm">{voiceEngine || t.voiceIdle}</p>
        <p className="mt-3 text-sm">
          {lang === "ur" ? (audit.grounding?.noteUr || audit.grounding?.noteEn) : audit.grounding?.noteEn}
        </p>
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
          {audit.trace.map((step, index) => {
            const actor =
              step.invokedBy === "gemini"
                ? t.invokedGemini
                : step.invokedBy === "runtime"
                  ? t.invokedRuntime
                  : t.invokedFixture;
            return (
              <li key={`${step.tool}-${index}`} className="grid gap-1 border-t border-[var(--line)] py-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold">
                    {lang === "ur" ? step.titleUr : step.titleEn}{" "}
                    <bdi className="mono text-xs font-normal text-[var(--quiet)]" dir="ltr">
                      ({step.tool})
                    </bdi>
                  </span>
                  <span className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="status-chip">{actor}</span>
                    <bdi className="mono text-[var(--quiet)]" dir="ltr">
                      {step.durationMs} ms
                    </bdi>
                  </span>
                </div>
                <p className="text-[var(--quiet)]">
                  {lang === "ur" ? step.resultSummaryUr : step.resultSummaryEn}
                </p>
              </li>
            );
          })}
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
      <p className="mt-4">
        <Link className="btn" href="/">
          <ArrowLeft className="size-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
          <span>{t.backStep}</span>
        </Link>
      </p>
    </div>
  );
}
