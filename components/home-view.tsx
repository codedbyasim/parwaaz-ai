"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  Briefcase,
  Building2,
  Camera,
  CheckCircle2,
  Compass,
  Database,
  FileText,
  FileUp,
  FileWarning,
  Globe,
  GraduationCap,
  Landmark,
  Plane,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Square,
  Sun,
  Trash2,
  UserCheck,
  Users,
  Volume2,
  X,
} from "lucide-react";
import { ClearHistoryButton } from "@/components/clear-history-button";
import {
  BrandMark,
  GlobalFlightMap,
  GoodPhoto,
  HeroIllustration,
  LockIcon,
} from "@/components/graphics";
import { usePrefs } from "@/components/prefs";
import { bandOf, type AuditSummary, type HealthStatus, type ScoreBand, type TraceStep } from "@/lib/domain";
import { MAX_BYTES, MAX_FILES } from "@/lib/limits";

type RouteChoice =
  | "uk-student"
  | "uk-visitor"
  | "schengen"
  | "canada"
  | "usa"
  | "australia"
  | "uae-gulf"
  | "other";

type Wizard = "home" | "country" | "papers" | "progress";
type RunSource = "upload" | "fatima" | "hassan" | null;

const STAGES = ["sending", "reading", "agent", "saving"] as const;

const DESTINATION_OPTIONS: {
  id: RouteChoice;
  titleKey:
    | "countryUkStudent"
    | "countryUkVisit"
    | "countryFrance"
    | "countryCanada"
    | "countryUsa"
    | "countryAustralia"
    | "countryUaeGulf"
    | "countryOther";
  subKey:
    | "countryUkStudentSub"
    | "countryUkVisitSub"
    | "countryFranceSub"
    | "countryCanadaSub"
    | "countryUsaSub"
    | "countryAustraliaSub"
    | "countryUaeGulfSub"
    | "countryOtherSub";
  Icon: typeof Globe;
}[] = [
  { id: "uk-student", titleKey: "countryUkStudent", subKey: "countryUkStudentSub", Icon: GraduationCap },
  { id: "uk-visitor", titleKey: "countryUkVisit", subKey: "countryUkVisitSub", Icon: Plane },
  { id: "schengen", titleKey: "countryFrance", subKey: "countryFranceSub", Icon: Landmark },
  { id: "canada", titleKey: "countryCanada", subKey: "countryCanadaSub", Icon: Compass },
  { id: "usa", titleKey: "countryUsa", subKey: "countryUsaSub", Icon: Building2 },
  { id: "australia", titleKey: "countryAustralia", subKey: "countryAustraliaSub", Icon: Sun },
  { id: "uae-gulf", titleKey: "countryUaeGulf", subKey: "countryUaeGulfSub", Icon: Briefcase },
  { id: "other", titleKey: "countryOther", subKey: "countryOtherSub", Icon: Globe },
];

const FEATURE_TILES = [
  { key: "tileKami" as const, Icon: Banknote },
  { key: "tileNaam" as const, Icon: UserCheck },
  { key: "tileInkar" as const, Icon: FileWarning },
  { key: "tileTheek" as const, Icon: CheckCircle2 },
];

const BAND_PILL_TONE: Record<ScoreBand, string> = {
  "not-ready": "light-red",
  "needs-work": "light-amber",
  "nearly-ready": "light-green",
  ready: "light-green",
};

function sniff(bytes: Uint8Array): boolean {
  if (bytes.length >= 5 && String.fromCharCode(...bytes.slice(0, 5)) === "%PDF-") return true;
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return true;
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return true;
  if (bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return true;
  return false;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function isImageCandidate(file: File): boolean {
  if (file.type.startsWith("image/")) return true;
  return /\.(jpe?g|png|webp|heic|heif)$/i.test(file.name);
}

async function compressImageFile(
  file: File,
  maxEdge = 1600,
  quality = 0.82,
): Promise<File> {
  if (typeof window === "undefined" || !isImageCandidate(file)) return file;
  try {
    let source: ImageBitmap | HTMLImageElement;
    let width = 0;
    let height = 0;
    let cleanup: (() => void) | null = null;
    if (typeof createImageBitmap === "function") {
      const bitmap = await createImageBitmap(file);
      source = bitmap;
      width = bitmap.width;
      height = bitmap.height;
      cleanup = () => bitmap.close();
    } else {
      const url = URL.createObjectURL(file);
      cleanup = () => URL.revokeObjectURL(url);
      source = await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error("decode failed"));
        img.src = url;
      });
      width = source.naturalWidth;
      height = source.naturalHeight;
    }
    try {
      if (!width || !height) return file;
      const scale = Math.min(1, maxEdge / Math.max(width, height));
      const targetW = Math.max(1, Math.round(width * scale));
      const targetH = Math.max(1, Math.round(height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d");
      if (!ctx) return file;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.drawImage(source, 0, 0, targetW, targetH);

      const encode = (q: number) =>
        new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", q));

      let blob = await encode(quality);
      if (blob && blob.size > 650 * 1024 && quality > 0.68) {
        const smaller = await encode(0.68);
        if (smaller && smaller.size < blob.size) blob = smaller;
      }
      if (!blob) return file;
      // Keep original only if it is already smaller AND already valid magic bytes
      if (blob.size >= file.size && file.size <= 500 * 1024 && file.type === "image/jpeg") {
        return file;
      }
      const baseName = file.name.replace(/\.[^.]+$/, "") || "photo";
      return new File([blob], `${baseName}.jpg`, {
        type: "image/jpeg",
        lastModified: file.lastModified,
      });
    } finally {
      cleanup?.();
    }
  } catch {
    return file;
  }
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
  const [lastRun, setLastRun] = useState<RunSource>(null);
  const abortRef = useRef<AbortController | null>(null);
  const progressRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [wizard]);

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
    setLastRun(demo);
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
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setError(t.failed);
      setBusy(false);
    }
  }

  async function addFiles(list: FileList | null) {
    const incoming = Array.from(list ?? []);
    if (!incoming.length) return;
    if (files.length + incoming.length > MAX_FILES) {
      setError(t.tooMany);
      return;
    }
    const processed: File[] = [];
    for (const rawFile of incoming) {
      const candidate = isImageCandidate(rawFile)
        ? await compressImageFile(rawFile, 1600, 0.82)
        : rawFile;
      if (candidate.size > MAX_BYTES) {
        setError(`${rawFile.name} ${t.tooBig}`);
        return;
      }
      const bytes = new Uint8Array(await candidate.slice(0, 16).arrayBuffer());
      if (!sniff(bytes)) {
        setError(`${rawFile.name} ${t.badType}`);
        return;
      }
      processed.push(candidate);
    }
    let next = [...files, ...processed];
    let combinedBytes = next.reduce((sum, file) => sum + file.size, 0);
    if (combinedBytes > MAX_BYTES) {
      // Second compact pass for any large images so multiple phone photos fit easily under 4 MB
      const compacted: File[] = [];
      for (const file of next) {
        if (isImageCandidate(file) && file.size > 320 * 1024) {
          compacted.push(await compressImageFile(file, 1200, 0.65));
        } else {
          compacted.push(file);
        }
      }
      next = compacted;
      combinedBytes = next.reduce((sum, file) => sum + file.size, 0);
    }
    if (combinedBytes > MAX_BYTES) {
      setError(t.totalTooBig);
      return;
    }
    setError("");
    setFiles(next);
  }

  function removeFileAt(indexToRemove: number) {
    setFiles((prev) => prev.filter((_, index) => index !== indexToRemove));
    setError("");
  }

  function clearAllFiles() {
    setFiles([]);
    setError("");
  }

  async function startUpload() {
    if (!files.length) {
      setError(t.noFileChosen);
      return;
    }
    const body = new FormData();
    if (country) body.append("destination", country);
    for (const file of files) body.append("files", file);
    setLastRun("upload");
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
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setError(t.failed);
      setBusy(false);
    }
  }

  function retryLastRun() {
    if (lastRun === "fatima" || lastRun === "hassan") {
      void startDemo(lastRun);
      return;
    }
    if (files.length > 0) {
      void startUpload();
    }
  }

  if (!prefs.picked) {
    return (
      <section className="mx-auto grid max-w-xl gap-5 py-8">
        <div className="flex flex-col items-center gap-3 text-center">
          <BrandMark size={84} className="rounded-2xl shadow-md" decorative />
          <h1 className="text-3xl font-bold">
            <span className="nast block text-4xl text-[var(--green)]" lang="ur">زبان چنیں</span>
            <span className="roman block mt-1" dir="ltr">Zuban chunein · Choose your language</span>
          </h1>
          <p className="max-w-md text-sm text-[var(--quiet)]">
            <span className="nast block text-base" lang="ur" dir="rtl">پاکستان سے دنیا بھر کے ویزا کا جائزہ</span>
            <span dir="ltr">Visa file audit for every destination from Pakistan</span>
          </p>
        </div>
        <button type="button" className="lang-card" onClick={() => setLang("ur")}>
          <span className="nast block text-5xl text-[var(--green)]" lang="ur">اردو</span>
          <span className="roman mt-1 block" dir="ltr">Urdu · اردو میں جاری رکھیں</span>
        </button>
        <button type="button" className="lang-card" onClick={() => setLang("en")}>
          <span className="block text-4xl text-[var(--green)]">English</span>
          <span className="nast mt-1 block text-lg text-[var(--quiet)]" lang="ur">انگریزی</span>
        </button>
      </section>
    );
  }

  const stageIndex =
    status === "saving"
      ? 3
      : status === "agent" || status === "tools"
        ? 2
        : status === "reading"
          ? 1
          : busy
            ? 0
            : -1;
  const stageLabel = { sending: t.sending, reading: t.reading, agent: t.agent, saving: t.saving };
  const stepNo = wizard === "country" ? 1 : wizard === "papers" ? 2 : wizard === "progress" ? 3 : 0;
  const bands: Record<ScoreBand, string> = {
    "not-ready": t.bandNotReady,
    "needs-work": t.bandNeedsWork,
    "nearly-ready": t.bandNearly,
    ready: t.bandReady,
  };

  const selectedOption = DESTINATION_OPTIONS.find((opt) => opt.id === country);
  const totalBytes = files.reduce((sum, file) => sum + file.size, 0);
  const geminiLabel =
    health.gemini === "api-key"
      ? t.geminiOn
      : health.gemini === "vertex-express"
        ? t.geminiExpress
        : health.gemini === "vertex"
          ? t.geminiVertex
          : t.geminiOff;
  const ttsLabel =
    health.tts === "credentials"
      ? t.ttsOn
      : health.tts === "api-key"
        ? t.ttsKey
        : t.ttsOff;
  const dbLabel =
    health.database === "postgres"
      ? t.dbPostgres
      : health.database === "sqlite"
        ? t.dbSqlite
        : t.dbDown;

  return (
    <div className="grid gap-5">
      {wizard !== "home" ? (
        <ol className="grid grid-cols-3 gap-2 text-center text-sm font-bold" aria-label={t.pipelineTitle}>
          {[t.stepCountry, t.stepPapers, t.stepResult].map((label, index) => (
            <li
              key={label}
              className={`card step-pill py-2 ${stepNo === index + 1 ? "step-on" : ""}`}
              aria-current={stepNo === index + 1 ? "step" : undefined}
            >
              <span className="block text-[var(--green)]" dir="ltr">{index + 1}</span>
              {label}
            </li>
          ))}
        </ol>
      ) : null}

      {wizard === "home" ? (
        <>
          <section className="hero-card grid grid-cols-1 items-center gap-6 md:grid-cols-[1.15fr_0.85fr]">
            <div className="grid min-w-0 justify-items-center gap-4 text-center md:justify-items-start md:text-start">
              <p className="badge-pill w-fit">
                <Globe className="size-4 shrink-0" aria-hidden="true" />
                <span>{t.globalBadge}</span>
              </p>
              <h1 className="text-3xl font-bold leading-snug md:text-4xl">{t.homeLead}</h1>
              <p className="text-base leading-relaxed text-[var(--quiet)]">{t.heroSubtitle}</p>
              <div className="flex w-full flex-wrap items-center justify-center gap-3 md:w-auto md:justify-start">
                <button className="btn w-full sm:w-auto" type="button" onClick={() => setWizard("country")}>
                  <span>{t.startCta}</span>
                  <ArrowRight className="size-5 shrink-0 rtl:rotate-180" aria-hidden="true" />
                </button>
                <p className="lock">
                  <ShieldCheck className="size-4 shrink-0 text-[var(--green)]" aria-hidden="true" />
                  <span>{t.lockBadge}</span>
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2 md:justify-start" aria-label={t.statusTitle}>
                <span className="status-chip" title={geminiLabel}>
                  <Sparkles className="size-3.5 shrink-0 text-[var(--green)]" aria-hidden="true" />
                  <span>
                    {t.statusLive}:{" "}
                    {health.gemini === "missing"
                      ? t.fallbackDemo
                      : prefs.lang === "ur"
                        ? geminiLabel
                        : health.model}
                  </span>
                </span>
                <span className="status-chip" title={ttsLabel}>
                  <Volume2 className="size-3.5 shrink-0 text-[var(--green)]" aria-hidden="true" />
                  <span>
                    {t.statusVoice}: {health.tts === "missing" ? t.voiceBrowserShort : t.voiceCloudShort}
                  </span>
                </span>
                <span className="status-chip" title={dbLabel}>
                  <Database className="size-3.5 shrink-0 text-[var(--green)]" aria-hidden="true" />
                  <span>{t.statusDb}: {dbLabel}</span>
                </span>
              </div>
            </div>
            <div>
              <HeroIllustration alt={t.homeLead} />
            </div>
          </section>

          <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {FEATURE_TILES.map(({ key, Icon }) => (
              <li key={key} className="card flex flex-col items-center justify-center gap-3 p-4 text-center font-bold">
                <span className="icon-badge">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span>{t[key]}</span>
              </li>
            ))}
          </ul>

          <section className="card grid grid-cols-1 items-center gap-5 md:grid-cols-[0.95fr_1.05fr]">
            <div>
              <GlobalFlightMap alt={t.globalShowcaseTitle} />
            </div>
            <div className="grid min-w-0 justify-items-center gap-3 text-center md:justify-items-start md:text-start">
              <h2 className="text-2xl font-bold">{t.globalShowcaseTitle}</h2>
              <p className="text-sm leading-relaxed text-[var(--quiet)]">{t.globalShowcaseBody}</p>
              <ul className="flex flex-wrap justify-center gap-2 md:justify-start">
                {DESTINATION_OPTIONS.map(({ id, titleKey, Icon }) => (
                  <li key={id} className="dest-pill">
                    <Icon className="size-3.5 text-[var(--green)]" aria-hidden="true" />
                    <span>{t[titleKey]}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section className="card flex items-center gap-4">
            <span className="icon-badge">
              <Users className="size-5" aria-hidden="true" />
            </span>
            <p className="text-lg font-bold leading-snug">{t.homeStory}</p>
          </section>

          {recent.length > 0 ? (
            <section className="grid gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="recent-title text-xl font-bold">{t.recentTitle}</h2>
                <ClearHistoryButton />
              </div>
              <ul className="grid gap-2">
                {recent.map((audit) => {
                  const band = bandOf(audit.score);
                  return (
                    <li key={audit.id}>
                      <Link
                        className="card flex min-h-14 flex-wrap items-center justify-between gap-2 no-underline hover:border-[var(--green)]"
                        href={`/audit/${audit.id}`}
                      >
                        <span className="font-bold">{audit.applicantName}</span>
                        <span className={`score-pill ${BAND_PILL_TONE[band]}`}>
                          <bdi dir="ltr">{audit.score}/100</bdi> · {bands[band]}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}
        </>
      ) : null}

      {wizard === "country" ? (
        <>
          <h1 className="text-3xl font-bold">{t.countryTitle}</h1>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4" role="radiogroup" aria-label={t.countryTitle}>
            {DESTINATION_OPTIONS.map(({ id, titleKey, subKey, Icon }) => (
              <button
                key={id}
                type="button"
                className="tile"
                role="radio"
                aria-checked={country === id}
                onClick={() => setCountry(id)}
              >
                <span className="icon-badge">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span className="text-base font-bold">{t[titleKey]}</span>
                <span className="text-xs font-normal text-[var(--quiet)]">{t[subKey]}</span>
              </button>
            ))}
          </div>
          <div className="dock flex gap-2">
            <button className="btn-line" type="button" onClick={() => setWizard("home")}>
              <ArrowLeft className="size-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
              <span>{t.backStep}</span>
            </button>
            <button className="btn" type="button" disabled={!country} onClick={() => setWizard("papers")}>
              <span>{t.nextStep}</span>
              <ArrowRight className="size-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
            </button>
          </div>
        </>
      ) : null}

      {wizard === "papers" ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-3xl font-bold">{t.stepPapers}</h1>
            {selectedOption ? (
              <span className="badge-pill">
                <selectedOption.Icon className="size-4 shrink-0" aria-hidden="true" />
                <span>{t[selectedOption.titleKey]}</span>
              </span>
            ) : null}
          </div>
          <p className="lock w-fit">
            <LockIcon />
            <span>{t.lockBadge}</span>
          </p>
          <p className="text-sm leading-relaxed text-[var(--quiet)]">{t.uploadConsent}</p>
          <div className="grid grid-cols-2 gap-3">
            <label htmlFor="camera-input" className="tile">
              <span className="icon-badge">
                <Camera className="size-5" aria-hidden="true" />
              </span>
              <span>{t.photoCta}</span>
            </label>
            <label htmlFor="files" className="tile">
              <span className="icon-badge">
                <FileUp className="size-5" aria-hidden="true" />
              </span>
              <span>{t.pdfCta}</span>
            </label>
          </div>
          <input
            id="camera-input"
            className="sr-only"
            type="file"
            accept="image/*"
            capture="environment"
            onChange={(event) => {
              void addFiles(event.target.files);
              event.target.value = "";
            }}
          />
          <input
            id="files"
            className="sr-only"
            type="file"
            accept="application/pdf,image/jpeg,image/png,image/webp,image/*"
            multiple
            onChange={(event) => {
              void addFiles(event.target.files);
              event.target.value = "";
            }}
          />

          {error ? <p role="alert" className="alert">{error} {t.recovery}</p> : null}

          {files.length > 0 ? (
            <section className="card grid gap-4 border-[var(--green)]" aria-label={t.documentsTitle}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-bold">
                  {t.totalSizeLabel}: <bdi dir="ltr">{formatBytes(totalBytes)} / 4.00 MB ({files.length}/{MAX_FILES})</bdi>
                </p>
                <button type="button" className="chip" onClick={clearAllFiles}>
                  <Trash2 className="size-4 shrink-0" aria-hidden="true" />
                  <span>{t.clearFiles}</span>
                </button>
              </div>
              <ul className="grid gap-2">
                {files.map((file, index) => (
                  <li
                    key={`${file.name}-${file.size}-${index}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3 py-2"
                  >
                    <div className="flex min-w-0 items-center gap-2.5" dir="ltr">
                      <FileText className="size-4 shrink-0 text-[var(--green)]" aria-hidden="true" />
                      <span className="truncate font-bold">{file.name}</span>
                      <span className="shrink-0 text-xs text-[var(--quiet)]">{formatBytes(file.size)}</span>
                    </div>
                    <button
                      type="button"
                      className="chip shrink-0"
                      aria-label={`${t.removeFile}: ${file.name}`}
                      onClick={() => removeFileAt(index)}
                    >
                      <X className="size-4" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>

              <div className="grid gap-2 border-t border-[var(--line)] pt-4">
                <p className="text-base font-bold">{t.resultLangTitle}</p>
                <p className="text-sm text-[var(--quiet)]">{t.resultLangHint}</p>
                <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label={t.resultLangTitle}>
                  <button
                    type="button"
                    className="tile"
                    role="radio"
                    aria-checked={prefs.lang === "en"}
                    onClick={() => setLang("en")}
                  >
                    <span className="text-lg font-bold" dir="ltr">English</span>
                  </button>
                  <button
                    type="button"
                    className="tile"
                    role="radio"
                    aria-checked={prefs.lang === "ur"}
                    onClick={() => setLang("ur")}
                  >
                    <span className="nast text-2xl font-bold" lang="ur">اردو</span>
                  </button>
                </div>
              </div>

              <button className="btn w-full" type="button" disabled={busy} onClick={() => void startUpload()}>
                <span>{t.startCta}</span>
                <ArrowRight className="size-5 shrink-0 rtl:rotate-180" aria-hidden="true" />
              </button>
            </section>
          ) : null}

          <div className="card grid gap-3">
            <GoodPhoto alt={t.goodPhoto} />
            <p className="text-sm leading-relaxed">
              <strong>{t.goodPhoto}.</strong> {t.whatsappHint}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button className="btn-line" type="button" disabled={busy} onClick={() => startDemo("fatima")}>
              {t.fatimaCta}
            </button>
            <button className="btn-line" type="button" disabled={busy} onClick={() => startDemo("hassan")}>
              {t.hassanCta}
            </button>
          </div>
          <p className="text-sm text-[var(--quiet)]">{t.fictional}</p>
          <div className="dock flex gap-2">
            <button className="btn-line" type="button" onClick={() => setWizard("country")}>
              <ArrowLeft className="size-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
              <span>{t.backStep}</span>
            </button>
            {files.length === 0 ? (
              <button className="btn" type="button" disabled onClick={() => void startUpload()}>
                <span>{t.startCta}</span>
                <ArrowRight className="size-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </>
      ) : null}

      {wizard === "progress" ? (
        <section ref={progressRef} tabIndex={-1} aria-live="polite" aria-busy={busy}>
          <h1 className="text-3xl font-bold">{t.stepResult}</h1>
          <ol className="mt-4 grid gap-2">
            {STAGES.map((stage, index) => {
              const state =
                stageIndex < 0 ? "wait" : index < stageIndex ? "done" : index === stageIndex ? "current" : "wait";
              const word = state === "done" ? t.stepDone : state === "current" ? t.stepNow : t.stepWait;
              return (
                <li key={stage} data-state={state} className="card stage-row">
                  <span>
                    {stageLabel[stage]}
                    {prefs.lang === "ur" && stage === "agent" ? (
                      <span className="roman block" dir="ltr">Hisab lagaya ja raha hai</span>
                    ) : null}
                  </span>
                  <span className="font-bold">{word}</span>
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
          {error ? <p role="alert" className="alert mt-3">{error}</p> : null}
          <p className="sr-only">{health.model}</p>
          <div className="dock mt-4 flex gap-2">
            {busy ? (
              <button className="btn" type="button" onClick={stop}>
                <Square className="size-4 shrink-0" aria-hidden="true" />
                <span>{t.cancelCheck}</span>
              </button>
            ) : (
              <>
                <button
                  className="btn-line"
                  type="button"
                  onClick={() => {
                    setError("");
                    setWizard("papers");
                  }}
                >
                  <ArrowLeft className="size-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
                  <span>{t.backToPapers}</span>
                </button>
                {lastRun === "fatima" || lastRun === "hassan" || files.length > 0 ? (
                  <button className="btn" type="button" onClick={retryLastRun}>
                    <RotateCcw className="size-4 shrink-0" aria-hidden="true" />
                    <span>{t.tryAgain}</span>
                  </button>
                ) : null}
              </>
            )}
          </div>
        </section>
      ) : null}
    </div>
  );
}
