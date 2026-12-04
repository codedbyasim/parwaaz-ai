"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { usePrefs } from "@/components/prefs";
import { bandOf, type AuditSummary, type HealthStatus, type TraceStep } from "@/lib/domain";

const STATUS: Record<string, keyof ReturnType<typeof usePrefs>["t"]> = {
  reading: "reading",
  agent: "agent",
  tools: "tools",
  saving: "saving",
};

export function HomeView({
  health,
  recent,
}: {
  health: HealthStatus;
  recent: AuditSummary[];
}) {
  const { t, prefs } = usePrefs();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [steps, setSteps] = useState<TraceStep[]>([]);
  const [names, setNames] = useState<string[]>([]);

  async function consume(response: Response) {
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
        let event:
          | { type: "status"; code: string }
          | { type: "tool"; step: TraceStep }
          | { type: "error"; message: string }
          | { type: "done"; audit: { id: string } };
        try {
          event = JSON.parse(line) as typeof event;
        } catch {
          continue;
        }
        if (event.type === "status") {
          const key = STATUS[event.code];
          setStatus(key ? t[key] : event.code);
        } else if (event.type === "tool") {
          seen.push(event.step);
          setSteps([...seen]);
        } else if (event.type === "error") {
          setError(event.message);
          setBusy(false);
        } else if (event.type === "done") {
          sessionStorage.setItem(`parwaaz-audit-${event.audit.id}`, JSON.stringify(event.audit));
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
    setStatus(t.reading);
    try {
      const response = await fetch("/api/audits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ demo }),
      });
      await consume(response);
    } catch {
      setError(t.failed);
      setBusy(false);
    }
  }

  async function startUpload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = event.currentTarget.elements.namedItem("files");
    if (!(input instanceof HTMLInputElement) || !input.files?.length) return;
    const body = new FormData();
    for (const file of input.files) body.append("files", file);
    setBusy(true);
    setError("");
    setSteps([]);
    setStatus(t.reading);
    try {
      const response = await fetch("/api/audits", { method: "POST", body });
      await consume(response);
    } catch {
      setError(t.failed);
      setBusy(false);
    }
  }

  const gemini =
    health.gemini === "api-key" ? t.geminiOn : health.gemini === "vertex" ? t.geminiVertex : t.geminiOff;
  const database =
    health.database === "postgres" ? t.dbPostgres : health.database === "sqlite" ? t.dbSqlite : t.dbDown;

  return (
    <div className="paper-grid flex flex-col gap-8">
      <section className="rounded-3xl border-2 border-[#cbbba4] bg-[#fffdf8] p-5 shadow-[6px_6px_0_#123532]">
        <p className="text-sm font-bold text-[#9a3412]">{t.eyebrow}</p>
        <h1 className="mt-2 text-4xl font-bold leading-tight">{t.heroTitle}</h1>
        <p className="mt-4 text-lg leading-relaxed">{t.heroBody}</p>
        <p className="mt-4 text-base leading-relaxed text-[#433628]">{t.notAdvice}</p>
      </section>

      <section className="grid gap-4" aria-label={t.fictional}>
        <article className="rounded-3xl border-2 border-[#9f1239] bg-[#fffdf8] p-5">
          <p className="text-sm font-bold uppercase tracking-wide text-[#9f1239]">{t.fictional}</p>
          <h2 className="mt-1 text-2xl font-bold">{t.fatimaTitle}</h2>
          <p className="mt-2 leading-relaxed">{t.fatimaBody}</p>
          <div className="mt-4 flex flex-col gap-3">
            <Button
              type="button"
              className="h-auto min-h-12 w-full whitespace-normal px-4 py-3 text-base"
              disabled={busy}
              onClick={() => startDemo("fatima")}
            >
              {t.fatimaCta}
            </Button>
            <SampleLinks id="fatima" packet={t.downloadPacket} pdfs={t.downloadPdfs} files={[
              "fatima-application.pdf",
              "fatima-bank-statement.pdf",
              "fatima-cnic.pdf",
              "fatima-noc.pdf",
              "fatima-tax-return.pdf",
              "fatima-refusal.pdf",
            ]} />
          </div>
        </article>
        <article className="rounded-3xl border-2 border-[#14532d] bg-[#fffdf8] p-5">
          <p className="text-sm font-bold uppercase tracking-wide text-[#14532d]">{t.fictional}</p>
          <h2 className="mt-1 text-2xl font-bold">{t.hassanTitle}</h2>
          <p className="mt-2 leading-relaxed">{t.hassanBody}</p>
          <div className="mt-4 flex flex-col gap-3">
            <Button
              type="button"
              variant="outline"
              className="h-auto min-h-12 w-full whitespace-normal border-2 px-4 py-3 text-base"
              disabled={busy}
              onClick={() => startDemo("hassan")}
            >
              {t.hassanCta}
            </Button>
            <SampleLinks id="hassan" packet={t.downloadPacket} pdfs={t.downloadPdfs} files={[
              "hassan-application.pdf",
              "hassan-bank-statement.pdf",
              "hassan-cnic.pdf",
              "hassan-noc.pdf",
              "hassan-tax-return.pdf",
              "hassan-itinerary.pdf",
            ]} />
          </div>
        </article>
      </section>

      <section className="rounded-3xl border-2 border-dashed border-[#123532] bg-[#fffdf8] p-5" aria-busy={busy}>
        <h2 className="text-2xl font-bold">{t.uploadTitle}</h2>
        <p className="mt-2 leading-relaxed">{t.uploadBody}</p>
        <form className="mt-4 flex flex-col gap-3" onSubmit={startUpload}>
          <label className="font-bold" htmlFor="files">
            {t.uploadHint}
          </label>
          <input
            id="files"
            name="files"
            type="file"
            multiple
            accept="application/pdf,image/jpeg,image/png,image/webp,text/plain,.txt"
            className="block w-full text-base file:me-3 file:min-h-12 file:rounded-xl file:border-2 file:border-[#123532] file:bg-[#efe4d2] file:px-4 file:font-bold"
            onChange={(event) =>
              setNames(Array.from(event.target.files ?? []).map((file) => file.name))
            }
          />
          {names.length > 0 && (
            <ul className="list-disc ps-5">
              {names.map((name) => (
                <li key={name}>{name}</li>
              ))}
            </ul>
          )}
          <Button
            type="submit"
            className="h-auto min-h-12 whitespace-normal px-4 py-3 text-base"
            disabled={busy || names.length === 0}
          >
            {t.uploadButton}
          </Button>
        </form>
        <div aria-live="polite" className="mt-4">
          {status && <p className="font-bold">{status}</p>}
          {error && (
            <p role="alert" className="mt-2 border-2 border-[#9f1239] bg-[#fff1f2] p-3 font-bold text-[#9f1239]">
              {error}
            </p>
          )}
          {steps.length > 0 && (
            <ol className="mt-3 flex flex-col gap-2">
              {steps.map((step, index) => (
                <li key={`${step.tool}-${index}`} className="rounded-xl bg-[#efe6d6] px-3 py-2">
                  <span className="font-mono text-sm">{step.tool}</span>
                  <span className="mt-1 block">
                    {prefs.lang === "ur" ? step.titleUr : step.titleEn}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </section>

      <section>
        <h2 className="text-2xl font-bold">{t.howTitle}</h2>
        <ol className="mt-3 flex flex-col gap-3">
          {[t.step1, t.step2, t.step3].map((step, index) => (
            <li key={step} className="flex gap-3 rounded-2xl bg-[#fffdf8] p-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#123532] font-bold text-[#fffaf3]">
                {index + 1}
              </span>
              <p className="leading-relaxed">{step}</p>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <h2 className="text-2xl font-bold">{t.toolsTitle}</h2>
        <ul className="mt-3 flex flex-col gap-2">
          {[t.tool1, t.tool2, t.tool3, t.tool4].map((tool) => (
            <li key={tool} className="rounded-2xl border border-[#cbbba4] bg-[#fffdf8] p-4 leading-relaxed">
              {tool}
            </li>
          ))}
        </ul>
      </section>

      <section aria-label={t.statusTitle}>
        <h2 className="text-2xl font-bold">{t.statusTitle}</h2>
        <ul className="mt-3 grid gap-2">
          {[gemini, health.tts === "credentials" ? t.ttsOn : t.ttsOff, database, health.blob === "vercel" ? t.blobVercel : t.blobLocal].map(
            (item) => (
              <li key={item} className="rounded-xl bg-[#123532] px-4 py-3 font-bold text-[#fffaf3]">
                {item}
              </li>
            ),
          )}
        </ul>
        <p className="mt-2 text-sm">Model: {health.model}</p>
      </section>

      <section>
        <h2 className="text-2xl font-bold">{t.recentTitle}</h2>
        {recent.length === 0 ? (
          <p className="mt-3 rounded-2xl border border-dashed border-[#cbbba4] p-4">{t.recentEmpty}</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {recent.map((audit) => (
              <li key={audit.id}>
                <a
                  className="flex min-h-12 items-center justify-between gap-3 rounded-2xl border border-[#cbbba4] bg-[#fffdf8] px-4 py-3"
                  href={`/audit/${audit.id}`}
                >
                  <span>
                    <span className="block font-bold">{audit.applicantName}</span>
                    <span className="text-sm">{audit.destination}</span>
                  </span>
                  <span className="font-bold" dir="ltr">
                    {audit.score}/100 ·{" "}
                    {
                      {
                        "not-ready": t.bandNotReady,
                        "needs-work": t.bandNeedsWork,
                        "nearly-ready": t.bandNearly,
                        ready: t.bandReady,
                      }[bandOf(audit.score)]
                    }
                  </span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function SampleLinks({
  id,
  packet,
  pdfs,
  files,
}: {
  id: string;
  packet: string;
  pdfs: string;
  files: string[];
}) {
  return (
    <div className="flex flex-col gap-1 text-base">
      <a className="font-bold underline" href={`/samples/${id}-packet.txt`}>
        {packet}
      </a>
      <details>
        <summary className="cursor-pointer font-bold underline">{pdfs}</summary>
        <ul className="mt-2 flex flex-col gap-1" dir="ltr">
          {files.map((file) => (
            <li key={file}>
              <a className="underline" href={`/samples/${file}`}>
                {file}
              </a>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
