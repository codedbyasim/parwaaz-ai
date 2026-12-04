import Link from "next/link";
import { cookies } from "next/headers";
import { ArrowLeft, ArrowRight, History, ShieldCheck } from "lucide-react";
import { ClearHistoryButton } from "@/components/clear-history-button";
import { listAudits } from "@/lib/db/repository";
import { bandOf, type ScoreBand } from "@/lib/domain";
import { copy } from "@/lib/i18n";
import { readOwnerHash } from "@/lib/owner";
import { parsePrefs } from "@/lib/prefs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BAND_PILL_TONE: Record<ScoreBand, string> = {
  "not-ready": "light-red",
  "needs-work": "light-amber",
  "nearly-ready": "light-green",
  ready: "light-green",
};

export default async function HistoryPage() {
  const jar = await cookies();
  const t = copy[parsePrefs(jar.get("parwaaz")?.value).lang];
  const ownerHash = await readOwnerHash();
  const audits = ownerHash ? await listAudits(ownerHash, 100).catch(() => []) : [];
  const bands: Record<ScoreBand, string> = {
    "not-ready": t.bandNotReady,
    "needs-work": t.bandNeedsWork,
    "nearly-ready": t.bandNearly,
    ready: t.bandReady,
  };

  return (
    <section className="grid gap-5">
      <p>
        <Link className="btn-line" href="/">
          <ArrowLeft className="size-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
          <span>{t.backStep}</span>
        </Link>
      </p>
      <div className="card grid gap-3">
        <h1 className="recent-title flex items-center gap-2.5 text-3xl font-bold sm:text-4xl">
          <History className="size-7 shrink-0 text-[var(--green)]" aria-hidden="true" />
          <span>{t.recentTitle}</span>
        </h1>
        <p className="flex items-start gap-2 text-sm leading-relaxed text-[var(--quiet)]">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-[var(--green)]" aria-hidden="true" />
          <span>{t.retentionNote} {t.privacy}</span>
        </p>
        {audits.length > 0 ? <ClearHistoryButton /> : null}
      </div>
      {audits.length === 0 ? (
        <div className="card grid gap-4">
          <p>{t.recentEmpty}</p>
          <p>
            <Link className="btn" href="/">
              <span>{t.startCta}</span>
              <ArrowRight className="size-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
            </Link>
          </p>
        </div>
      ) : (
        <ul className="grid gap-3">
          {audits.map((audit) => {
            const band = bandOf(audit.score);
            return (
              <li key={audit.id}>
                <Link
                  className="card flex min-h-14 flex-wrap items-center justify-between gap-3 no-underline hover:border-[var(--green)]"
                  href={`/audit/${audit.id}`}
                >
                  <span>
                    <span className="block text-xs font-bold text-[var(--quiet)]">
                      {audit.mode === "demo" && audit.engine === "gemini"
                        ? `${t.fictional} · ${t.liveGemini}`
                        : audit.engine === "gemini"
                          ? t.liveGemini
                          : t.fallbackDemo}
                    </span>
                    <span className="text-xl font-bold sm:text-2xl">{audit.applicantName}</span>
                  </span>
                  <span className={`score-pill ${BAND_PILL_TONE[band]}`}>
                    <bdi dir="ltr">{audit.score}/100</bdi> · {bands[band]}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
