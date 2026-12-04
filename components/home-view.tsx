"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { GoodPhoto, LockIcon, ParentMark, WomanMark } from "@/components/graphics";
import { usePrefs } from "@/components/prefs";
import { bandOf, type AuditSummary, type HealthStatus, type TraceStep } from "@/lib/domain";
import { MAX_BYTES, MAX_FILES } from "@/lib/limits";

type RouteChoice = "uk-student" | "uk-visitor" | "schengen";
type Wizard = "home" | "country" | "papers" | "progress";

const STAGES = ["sending", "reading", "agent", "saving"] as const;

function sniff(bytes: Uint8Array): boolean {
  if (bytes.length >= 5 && String.fromCharCode(...bytes.slice(0, 5)) === "%PDF-") return true;
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return true;
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return true;
  if (bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return true;
  return false;
}

export function HomeView({ health, recent }: { health: HealthStatus; recent: AuditSummary[] }) {
  const { t, prefs, setLang } = usePrefs();
  const router = useRouter();
  const [wizard, setWizard] = useState<Wizard>("home");
  const [country, setCountry] = useState<RouteChoice | "">("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [steps, setSteps] = useState<TraceStep[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const abortRef = useRef<AbortController | null>(null);
  const progressRef = useRef<HTMLElement | null>(null);
  const cameraRef = useRef<HTMLInputElement | null>(null);
  const pdfRef = useRef<HTMLInputElement | null>(null);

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
    setWizard("progress");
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

  async function addFiles(list: FileList | null) {
    const incoming = Array.from(list ?? []);
    const next = [...files, ...incoming].slice(0, MAX_FILES + 1);
    if (next.length > MAX_FILES) {
      setError(t.tooMany);
      return;
    }
    for (const file of incoming) {
      if (file.size > MAX_BYTES) {
        setError(`${file.name} ${t.tooBig}`);
        return;
      }
      const bytes = new Uint8Array(await file.slice(0, 16).arrayBuffer());
      if (!sniff(bytes)) {
        setError(`${file.name} ${t.badType}`);
        return;
      }
    }
    setError("");
    setFiles(next);
  }

  async function startUpload() {
    if (!files.length) {
      setError(t.noFileChosen);
      return;
    }
    const body = new FormData();
    for (const file of files) body.append("files", file);
    setWizard("progress");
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

  if (!prefs.picked) {
    return (
      <section className="mx-auto grid max-w-xl gap-4 py-6">
        <h1 className="text-center text-3xl font-bold">
          <span className="nast block text-4xl" lang="ur">زبان چنیں</span>
          <span className="roman" dir="ltr">Zuban chunein</span>
        </h1>
        <button type="button" className="lang-card" onClick={() => setLang("ur")}>
          <span className="nast block text-5xl" lang="ur">اردو</span>
          <span className="roman" dir="ltr">Urdu</span>
        </button>
        <button type="button" className="lang-card" onClick={() => setLang("en")}>
          <span className="block text-4xl">English</span>
          <span className="nast" lang="ur">انگریزی</span>
        </button>
      </section>
    );
  }

  const stageIndex = status === "saving" ? 3 : status === "agent" || status === "tools" ? 2 : status === "reading" ? 1 : busy ? 0 : -1;
  const stageLabel = { sending: t.sending, reading: t.reading, agent: t.agent, saving: t.saving };
  const stepNo = wizard === "country" ? 1 : wizard === "papers" ? 2 : wizard === "progress" ? 3 : 0;
  const bands = {
    "not-ready": t.bandNotReady,
    "needs-work": t.bandNeedsWork,
    "nearly-ready": t.bandNearly,
    ready: t.bandReady,
  };

  return (
    <div className="grid gap-4">
      {wizard !== "home" && (
        <ol className="grid grid-cols-3 gap-2 text-center text-sm font-bold" aria-label={t.pipelineTitle}>
          {[t.stepCountry, t.stepPapers, t.stepResult].map((label, index) => (
            <li key={label} className="card py-2" aria-current={stepNo === index + 1 ? "step" : undefined}>
              <span className="block text-[var(--green)]" dir="ltr">{index + 1}</span>
              {label}
            </li>
          ))}
        </ol>
      )}

      {wizard === "home" && (
        <>
          <section className="grid items-center gap-4 md:grid-cols-[1fr_auto]">
            <div>
              <h1 className="text-3xl font-bold leading-snug md:text-4xl">{t.homeLead}</h1>
              {prefs.lang === "ur" && <p className="roman" dir="ltr">{t.startRoman}</p>}
              <p className="lock mt-4"><LockIcon />{t.lockBadge}</p>
            </div>
            <div className="flex justify-center gap-4" aria-hidden="true">
              <WomanMark />
              <ParentMark />
            </div>
          </section>
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {[t.tileKami, t.tileNaam, t.tileInkar, t.tileTheek].map((label) => (
              <li key={label} className="tile">{label}</li>
            ))}
          </ul>
          <section className="card grid items-center gap-4 md:grid-cols-[auto_1fr]">
            <div className="flex justify-center gap-3" aria-hidden="true">
              <WomanMark />
              <ParentMark />
            </div>
            <p className="text-lg font-bold leading-snug">{t.homeStory}</p>
          </section>
          {recent.length > 0 && (
            <section>
              <h2 className="text-xl font-bold">{t.recentTitle}</h2>
              <ul className="mt-2">
                {recent.map((audit) => (
                  <li key={audit.id}>
                    <a className="card mt-2 flex min-h-12 items-center justify-between" href={`/audit/${audit.id}`}>
                      <span className="font-bold">{audit.applicantName}</span>
                      <span dir="ltr">{audit.score} · {bands[bandOf(audit.score)]}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <div className="dock">
            <button className="btn" type="button" onClick={() => setWizard("country")}>{t.startCta}</button>
          </div>
        </>
      )}

      {wizard === "country" && (
        <>
          <h1 className="text-3xl font-bold">{t.countryTitle}</h1>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3" role="radiogroup" aria-label={t.countryTitle}>
            {([
              ["uk-student", t.countryUkStudent],
              ["uk-visitor", t.countryUkVisit],
              ["schengen", t.countryFrance],
            ] as const).map(([id, label]) => (
              <button key={id} type="button" className="tile" role="radio" aria-checked={country === id} onClick={() => setCountry(id)}>
                {label}
              </button>
            ))}
          </div>
          <div className="dock flex gap-2">
            <button className="btn-line" type="button" onClick={() => setWizard("home")}>{t.backStep}</button>
            <button className="btn" type="button" disabled={!country} onClick={() => setWizard("papers")}>{t.nextStep}</button>
          </div>
        </>
      )}

      {wizard === "papers" && (
        <>
          <h1 className="text-3xl font-bold">{t.stepPapers}</h1>
          <p className="lock"><LockIcon />{t.lockBadge}</p>
          <div className="grid grid-cols-2 gap-3">
            <button className="tile" type="button" onClick={() => cameraRef.current?.click()}>{t.photoCta}</button>
            <button className="tile" type="button" onClick={() => pdfRef.current?.click()}>{t.pdfCta}</button>
          </div>
          <GoodPhoto />
          <p>{t.goodPhoto}. {t.whatsappHint}</p>
          <input ref={cameraRef} className="sr-only" tabIndex={-1} aria-hidden="true" type="file" accept="image/*" capture="environment" multiple onChange={(event) => void addFiles(event.target.files)} />
          <input ref={pdfRef} id="files" className="sr-only" tabIndex={-1} aria-hidden="true" type="file" accept="application/pdf,image/jpeg,image/png,image/webp" multiple onChange={(event) => void addFiles(event.target.files)} />
          <ul>
            {files.map((file) => (
              <li key={`${file.name}-${file.size}`} className="card mt-2" dir="ltr">{file.name}</li>
            ))}
          </ul>
          {error && <p role="alert" className="alert">{error} {t.recovery}</p>}
          <div className="grid grid-cols-2 gap-3">
            <button className="btn-line" type="button" disabled={busy} onClick={() => startDemo("fatima")}>{t.fatimaCta}</button>
            <button className="btn-line" type="button" disabled={busy} onClick={() => startDemo("hassan")}>{t.hassanCta}</button>
          </div>
          <p className="text-sm text-[var(--quiet)]">{t.fictional}</p>
          <div className="dock flex gap-2">
            <button className="btn-line" type="button" onClick={() => setWizard("country")}>{t.backStep}</button>
            <button className="btn" type="button" disabled={!files.length} onClick={() => void startUpload()}>{t.uploadButton}</button>
          </div>
        </>
      )}

      {wizard === "progress" && (
        <section ref={progressRef} tabIndex={-1} aria-live="polite" aria-busy={busy}>
          <h1 className="text-3xl font-bold">{t.stepResult}</h1>
          <ol className="mt-4 grid gap-2">
            {STAGES.map((stage, index) => {
              const state = stageIndex < 0 ? "wait" : index < stageIndex ? "done" : index === stageIndex ? "current" : "wait";
              const word = state === "done" ? t.stepDone : state === "current" ? t.stepNow : t.stepWait;
              return (
                <li key={stage} data-state={state} className="card flex min-h-12 items-center justify-between gap-3">
                  <span>
                    {stageLabel[stage]}
                    {prefs.lang === "ur" && stage === "agent" && <span className="roman block" dir="ltr">Hisab lagaya ja raha hai</span>}
                  </span>
                  <span>{word}</span>
                </li>
              );
            })}
          </ol>
          <ol className="mt-3">
            {steps.map((step, index) => (
              <li key={`${step.tool}-${index}`} className="card mt-2">
                <p className="font-bold">{prefs.lang === "ur" ? step.titleUr : step.titleEn}</p>
                <p>{prefs.lang === "ur" ? step.resultSummaryUr : step.resultSummaryEn}</p>
              </li>
            ))}
          </ol>
          {error && <p role="alert" className="alert mt-3">{error}</p>}
          <p className="sr-only">{health.model}</p>
          <div className="dock">
            <button className="btn" type="button" onClick={stop} disabled={!busy}>{t.cancelCheck}</button>
          </div>
        </section>
      )}
    </div>
  );
}
