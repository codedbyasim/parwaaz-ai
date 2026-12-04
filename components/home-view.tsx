"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { usePrefs } from "@/components/prefs";
import { bandOf, type AuditSummary, type HealthStatus, type TraceStep } from "@/lib/domain";

const STATUS: Record<string, "reading" | "agent" | "tools" | "saving"> = {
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
    if (!response.ok && !response.body) {
      setError(t.failed);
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
    if (!(input instanceof HTMLInputElement) || !input.files?.length) {
      setError(t.noFileChosen);
      return;
    }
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
    health.gemini === "api-key"
      ? t.geminiOn
      : health.gemini === "vertex-express"
        ? t.geminiExpress
        : health.gemini === "vertex"
          ? t.geminiVertex
          : t.geminiOff;
  const voice =
    health.tts === "credentials" ? t.ttsOn : health.tts === "api-key" ? t.ttsKey : t.ttsOff;
  const files =
    health.blob === "vercel" ? t.blobVercel : health.blob === "memory" ? t.blobMemory : t.blobLocal;
  const database =
    health.database === "postgres" ? t.dbPostgres : health.database === "sqlite" ? t.dbSqlite : t.dbDown;
  const bands = {
    "not-ready": t.bandNotReady,
    "needs-work": t.bandNeedsWork,
    "nearly-ready": t.bandNearly,
    ready: t.bandReady,
  };

  return (
    <div>
      <section className="grid items-start gap-10 border-b border-[var(--ink)] pb-10 lg:grid-cols-[1.4fr_0.8fr]">
        <div>
          <p className="kicker">{t.eyebrow}</p>
          <h1 className="display mt-4 max-w-[14ch] text-[clamp(2.7rem,6.2vw,4.8rem)]">{t.heroTitle}</h1>
          <p className="mt-6 max-w-[40rem] text-lg leading-relaxed text-[var(--quiet)]">{t.heroBody}</p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <button type="button" className="btn-ink" disabled={busy} onClick={() => startDemo("fatima")}>
              {t.fatimaCta}
            </button>
            <button type="button" className="btn-line" disabled={busy} onClick={() => startDemo("hassan")}>
              {t.hassanCta}
            </button>
          </div>
          <p className="mt-6 max-w-[40rem] text-sm leading-relaxed text-[var(--quiet)]">{t.notAdvice}</p>
        </div>
        <aside aria-label={t.fictional}>
          <p className="kicker mb-3">{t.fictional}</p>
          <div className="ledger">
            <article className="row">
              <p className="text-sm font-semibold text-[var(--brass)]">UK Student</p>
              <div>
                <h2 className="display text-2xl">{t.fatimaTitle}</h2>
                <p className="mt-1 text-sm leading-relaxed text-[var(--quiet)]">{t.fatimaBody}</p>
                <p className="mt-2 text-sm">
                  <a className="underline underline-offset-4" href="/samples/fatima-packet.txt">
                    {t.downloadPacket}
                  </a>
                </p>
              </div>
            </article>
            <article className="row">
              <p className="text-sm font-semibold text-[var(--brass)]">Schengen</p>
              <div>
                <h2 className="display text-2xl">{t.hassanTitle}</h2>
                <p className="mt-1 text-sm leading-relaxed text-[var(--quiet)]">{t.hassanBody}</p>
                <p className="mt-2 text-sm">
                  <a className="underline underline-offset-4" href="/samples/hassan-packet.txt">
                    {t.downloadPacket}
                  </a>
                </p>
              </div>
            </article>
          </div>
          <details className="mt-3 text-sm">
            <summary className="min-h-11 cursor-pointer font-semibold">{t.downloadPdfs}</summary>
            <ul className="mt-2 space-y-1" dir="ltr">
              {[
                "fatima-bank-statement.pdf",
                "fatima-cnic.pdf",
                "fatima-noc.pdf",
                "fatima-refusal.pdf",
                "hassan-bank-statement.pdf",
                "hassan-itinerary.pdf",
              ].map((file) => (
                <li key={file}>
                  <a className="underline underline-offset-4" href={`/samples/${file}`}>
                    {file}
                  </a>
                </li>
              ))}
            </ul>
          </details>
        </aside>
      </section>

      <section className="grid gap-10 border-b border-[var(--rule)] py-10 lg:grid-cols-[1fr_1fr]" aria-busy={busy}>
        <div>
          <h2 className="display text-4xl">{t.uploadTitle}</h2>
          <p className="mt-3 max-w-xl leading-relaxed text-[var(--quiet)]">{t.uploadBody}</p>
          <form className="mt-6" onSubmit={startUpload}>
            <label className="block text-sm font-semibold" htmlFor="files">
              {t.uploadHint}
            </label>
            <input
              id="files"
              name="files"
              type="file"
              multiple
              accept="application/pdf,image/jpeg,image/png,image/webp,text/plain,.txt"
              className="mt-2 block w-full text-base file:me-4 file:min-h-11 file:border file:border-[var(--ink)] file:bg-transparent file:px-3 file:font-semibold"
              onChange={(event) => setNames(Array.from(event.target.files ?? []).map((file) => file.name))}
            />
            <p className="mt-2 min-h-6 text-sm text-[var(--quiet)]">
              {names.length ? names.join(", ") : t.noFileChosen}
            </p>
            <button type="submit" className="btn-ink mt-3" disabled={busy || names.length === 0}>
              {t.uploadButton}
            </button>
          </form>
          {error && (
            <p role="alert" className="alert mt-4">
              {error}
            </p>
          )}
        </div>
        <div aria-live="polite">
          <p className="kicker">{t.recorderTitle}</p>
          {!busy && steps.length === 0 && (
            <p className="mt-3 text-sm leading-relaxed text-[var(--quiet)]">{t.recorderEmpty}</p>
          )}
          {status && <p className="mt-3 font-semibold">{status}</p>}
          {steps.length > 0 && (
            <ol className="recorder mt-3">
              {steps.map((step, index) => (
                <li key={`${step.tool}-${index}`} className="py-2">
                  <span dir="ltr">{String(index + 1).padStart(2, "0")} {step.tool.replaceAll("_", "_\u200b")}</span>
                  <span className="mt-1 block text-[var(--quiet)]">
                    {prefs.lang === "ur" ? step.titleUr : step.titleEn}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </section>

      <section className="border-b border-[var(--rule)] py-10">
        <h2 className="display text-4xl">{t.howTitle}</h2>
        <ol className="mt-6">
          {[t.step1, t.step2, t.step3].map((step, index) => (
            <li key={step} className="grid gap-3 border-t border-[var(--rule)] py-5 sm:grid-cols-[4rem_1fr]">
              <span className="display text-3xl text-[var(--green)]">{String(index + 1).padStart(2, "0")}</span>
              <p className="max-w-2xl text-lg leading-relaxed">{step}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="grid gap-10 border-b border-[var(--rule)] py-10 lg:grid-cols-2">
        <div>
          <h2 className="display text-4xl">{t.toolsTitle}</h2>
          <ul className="mt-4">
            {[t.tool1, t.tool2, t.tool3, t.tool4].map((tool) => (
              <li key={tool} className="border-t border-[var(--rule)] py-3 leading-relaxed">
                {tool}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="display text-4xl">{t.statusTitle}</h2>
          <dl className="mt-4">
            {[
              ["Gemini", gemini],
              ["Voice", voice],
              ["Database", database],
              ["Files", files],
              ["Model", health.model],
            ].map(([term, value]) => (
              <div key={term} className="grid gap-1 border-t border-[var(--rule)] py-3 sm:grid-cols-[7rem_1fr]">
                <dt className="text-sm font-semibold uppercase tracking-wide text-[var(--quiet)]">{term}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="pt-10">
        <div className="flex items-end justify-between gap-4">
          <h2 className="display text-4xl">{t.recentTitle}</h2>
          <a className="btn-line" href="/history">
            {t.historyLink}
          </a>
        </div>
        {recent.length === 0 ? (
          <p className="mt-4 border-t border-[var(--ink)] py-6 text-[var(--quiet)]">{t.recentEmpty}</p>
        ) : (
          <div className="ledger mt-4">
            {recent.map((audit) => (
              <a key={audit.id} href={`/audit/${audit.id}`}>
                <span className="text-sm font-semibold uppercase tracking-wide text-[var(--quiet)]">{audit.destination}</span>
                <span className="display text-2xl">{audit.applicantName}</span>
                <span className="font-semibold" dir="ltr">
                  {audit.score} · {bands[bandOf(audit.score)]}
                </span>
              </a>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
