"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { DocumentStack, RouteDrawing } from "@/components/graphics";
import { usePrefs } from "@/components/prefs";
import { bandOf, type AuditSummary, type HealthStatus, type TraceStep } from "@/lib/domain";
import { MAX_BYTES, MAX_FILES } from "@/lib/limits";

const STAGES = ["sending", "reading", "agent", "saving"] as const;

function sniff(bytes: Uint8Array): boolean {
  if (bytes.length >= 5 && String.fromCharCode(...bytes.slice(0, 5)) === "%PDF-") return true;
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return true;
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return true;
  if (bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return true;
  return false;
}

export function HomeView({ health, recent }: { health: HealthStatus; recent: AuditSummary[] }) {
  const { t, prefs } = usePrefs();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [steps, setSteps] = useState<TraceStep[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const abortRef = useRef<AbortController | null>(null);
  const progressRef = useRef<HTMLElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!busy) return;
    progressRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      abortRef.current?.abort();
      setBusy(false);
      setStatus("");
      setError(t.stopped);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, t.stopped]);

  function stop() {
    abortRef.current?.abort();
    setBusy(false);
    setStatus("");
    setError(t.stopped);
  }

  async function consume(response: Response) {
    if (!response.ok) {
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      setError(data?.error || t.failed);
      setBusy(false);
      return;
    }
    if (!response.body) {
      setError(t.failed);
      setBusy(false);
      return;
    }
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    const seen: TraceStep[] = [];
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        if (!line.trim()) continue;
        let event: { type: string; code?: string; message?: string; step?: TraceStep; audit?: { id: string } };
        try {
          event = JSON.parse(line) as typeof event;
        } catch {
          continue;
        }
        if (event.type === "status" && event.code) setStatus(event.code);
        else if (event.type === "tool" && event.step) {
          seen.push(event.step);
          setSteps([...seen]);
          setStatus("agent");
        } else if (event.type === "error") {
          setError(event.message || t.failed);
          setBusy(false);
        } else if (event.type === "done" && event.audit) {
          router.push(`/audit/${event.audit.id}`);
        }
      }
    }
    setBusy(false);
  }

  async function startDemo(demo: "fatima" | "hassan") {
    setBusy(true);
    setError("");
    setSteps([]);
    setStatus("sending");
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const response = await fetch("/api/audits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ demo }),
        signal: controller.signal,
      });
      await consume(response);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setError(t.failed);
      setBusy(false);
    }
  }

  async function onFiles(list: FileList | null) {
    const next = Array.from(list ?? []);
    if (next.length > MAX_FILES) {
      setError(t.tooMany);
      setFiles([]);
      return;
    }
    for (const file of next) {
      if (file.size > MAX_BYTES) {
        setError(`${file.name} ${t.tooBig}`);
        setFiles([]);
        return;
      }
      const bytes = new Uint8Array(await file.slice(0, 16).arrayBuffer());
      if (!sniff(bytes)) {
        setError(`${file.name} ${t.badType}`);
        setFiles([]);
        return;
      }
    }
    setError("");
    setFiles(next);
  }

  async function startUpload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!files.length) {
      setError(t.noFileChosen);
      return;
    }
    const body = new FormData();
    for (const file of files) body.append("files", file);
    setBusy(true);
    setError("");
    setSteps([]);
    setStatus("sending");
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const response = await fetch("/api/audits", { method: "POST", body, signal: controller.signal });
      await consume(response);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setError(t.failed);
      setBusy(false);
    }
  }

  function clearFiles() {
    setFiles([]);
    setError("");
    if (inputRef.current) inputRef.current.value = "";
  }

  const stageIndex = status === "saving" ? 3 : status === "agent" || status === "tools" ? 2 : status === "reading" ? 1 : busy ? 0 : -1;
  const bands = {
    "not-ready": t.bandNotReady,
    "needs-work": t.bandNeedsWork,
    "nearly-ready": t.bandNearly,
    ready: t.bandReady,
  };
  const stageLabel = {
    sending: t.sending,
    reading: t.reading,
    agent: t.agent,
    saving: t.saving,
  };

  return (
    <div className="stack">
      <section className="grid items-start gap-8 lg:grid-cols-[1.2fr_0.8fr]">
        <div>
          <p className="text-sm font-bold text-[var(--green)]">{t.eyebrow}</p>
          <h1 className="mt-4 max-w-[18ch] text-4xl font-bold leading-tight md:text-5xl">{t.heroTitle}</h1>
          <p className="mt-4 max-w-xl text-lg leading-relaxed">{t.heroBody}</p>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-[var(--quiet)]">{t.notAdvice}</p>
        </div>
        <RouteDrawing />
      </section>

      <section className="grid items-start gap-6 border-t border-[var(--ink)] pt-8 lg:grid-cols-[auto_1fr]">
        <DocumentStack />
        <div>
          <h2 className="text-2xl font-bold">{t.problemTitle}</h2>
          <p className="mt-3 max-w-2xl leading-relaxed">{t.problemBody}</p>
        </div>
      </section>

      <section className="border-t border-[var(--ink)] pt-8">
        <h2 className="text-2xl font-bold">{t.agentsTitle}</h2>
        <p className="mt-3 max-w-2xl leading-relaxed">{t.agentsBody}</p>
        <h3 className="mt-6 text-lg font-bold">{t.pipelineTitle}</h3>
        <ol className="pipeline mt-4 max-w-xl">
          <li><strong>{t.step1}</strong></li>
          <li><strong>{t.tool1}</strong></li>
          <li><strong>{t.tool2}</strong></li>
          <li><strong>{t.tool3}</strong></li>
          <li><strong>{t.tool4}</strong></li>
          <li><strong>{t.step3}</strong></li>
        </ol>
      </section>

      <section id="try" className="sheet" aria-busy={busy}>
        <h2 className="text-2xl font-bold">{t.uploadTitle}</h2>
        <p className="mt-2 text-sm leading-relaxed">{t.privacy}</p>
        <form className="mt-4 stack" onSubmit={startUpload}>
          <label className="font-bold" htmlFor="files">{t.uploadHint}</label>
          <input
            ref={inputRef}
            id="files"
            name="files"
            type="file"
            multiple
            accept="application/pdf,image/jpeg,image/png,image/webp"
            className="block min-h-11 w-full"
            aria-describedby="files-help"
            onChange={(event) => void onFiles(event.target.files)}
          />
          <p id="files-help" className="text-sm text-[var(--quiet)]">{t.uploadBody}</p>
          <ul>
            {files.map((file) => (
              <li key={`${file.name}-${file.size}`} dir="ltr">{file.name} · {file.size.toLocaleString("en-GB")} bytes</li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-3">
            <button className="btn" type="submit" disabled={busy || files.length === 0}>{t.uploadButton}</button>
            <button className="btn-line" type="button" onClick={clearFiles} disabled={busy || files.length === 0}>{t.clearFiles}</button>
          </div>
        </form>
        <div className="mt-6 flex flex-wrap gap-3">
          <button className="btn-line" type="button" disabled={busy} onClick={() => startDemo("fatima")}>{t.fatimaCta}</button>
          <button className="btn-line" type="button" disabled={busy} onClick={() => startDemo("hassan")}>{t.hassanCta}</button>
        </div>
        <p className="mt-3 text-sm text-[var(--quiet)]">{t.fictional}. {t.fatimaBody}</p>
        {error && (
          <p role="alert" className="alert mt-4" tabIndex={-1}>
            {error} {t.recovery}
          </p>
        )}
        <section ref={progressRef} tabIndex={-1} aria-live="polite" className="live mt-6">
          <h3 className="font-bold">{busy ? t.reading : t.recorderTitle}</h3>
          <ol className="mt-3">
            {STAGES.map((stage, index) => {
              const state = stageIndex < 0 ? "wait" : index < stageIndex ? "done" : index === stageIndex ? "current" : "wait";
              const word = state === "done" ? t.stepDone : state === "current" ? t.stepNow : t.stepWait;
              return (
                <li key={stage} data-state={state} className="flex min-h-11 items-center justify-between gap-4 border-t border-[var(--line)]">
                  <span>{stageLabel[stage]}</span>
                  <span className="text-sm">{word}</span>
                </li>
              );
            })}
          </ol>
          {steps.length > 0 && (
            <ol className="mt-4">
              {steps.map((step, index) => (
                <li key={`${step.tool}-${index}`} className="border-t border-[var(--line)] py-2">
                  <span className="font-bold">{prefs.lang === "ur" ? step.titleUr : step.titleEn}</span>
                  <span className="mt-1 block text-sm">{prefs.lang === "ur" ? step.resultSummaryUr : step.resultSummaryEn}</span>
                </li>
              ))}
            </ol>
          )}
          {busy && (
            <button className="btn mt-4" type="button" onClick={stop}>{t.cancelCheck}</button>
          )}
          <p className="mt-2 text-sm text-[var(--quiet)]">{t.escapeHint}</p>
        </section>
      </section>

      <details className="border-t border-[var(--ink)] py-4">
        <summary className="min-h-11 cursor-pointer font-bold">{t.statusTitle}</summary>
        <dl className="mt-3">
          <div className="grid gap-1 border-t border-[var(--line)] py-2 sm:grid-cols-[8rem_1fr]"><dt>Gemini</dt><dd>{health.gemini === "vertex-express" ? t.geminiExpress : health.gemini === "vertex" ? t.geminiVertex : health.gemini === "api-key" ? t.geminiOn : t.geminiOff}</dd></div>
          <div className="grid gap-1 border-t border-[var(--line)] py-2 sm:grid-cols-[8rem_1fr]"><dt>Model</dt><dd dir="ltr">{health.model}</dd></div>
          <div className="grid gap-1 border-t border-[var(--line)] py-2 sm:grid-cols-[8rem_1fr]"><dt>Voice</dt><dd>{health.tts === "credentials" ? t.ttsOn : health.tts === "api-key" ? t.ttsKey : t.ttsOff}</dd></div>
          <div className="grid gap-1 border-t border-[var(--line)] py-2 sm:grid-cols-[8rem_1fr]"><dt>Files</dt><dd>{t.filesNotStored}</dd></div>
        </dl>
      </details>

      <section>
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-2xl font-bold">{t.recentTitle}</h2>
          <a className="btn-line" href="/history">{t.historyLink}</a>
        </div>
        {recent.length === 0 ? <p className="mt-4 text-[var(--quiet)]">{t.recentEmpty}</p> : (
          <ul className="mt-4">
            {recent.map((audit) => (
              <li key={audit.id} className="border-t border-[var(--line)]">
                <a className="grid min-h-11 gap-1 py-3 sm:grid-cols-[1fr_auto]" href={`/audit/${audit.id}`}>
                  <span className="font-bold">{audit.applicantName}</span>
                  <span dir="ltr">{audit.score} · {bands[bandOf(audit.score)]}</span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
