import Link from "next/link";
import { listAudits } from "@/lib/db/repository";
import { bandOf } from "@/lib/domain";
import { copy } from "@/lib/i18n";
import { readOwnerHash } from "@/lib/owner";
import { cookies } from "next/headers";
import { parsePrefs } from "@/lib/prefs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function HistoryPage() {
  const jar = await cookies();
  const t = copy[parsePrefs(jar.get("parwaaz")?.value).lang];
  const ownerHash = await readOwnerHash();
  const audits = ownerHash ? await listAudits(ownerHash, 100).catch(() => []) : [];
  const bands = {
    "not-ready": t.bandNotReady,
    "needs-work": t.bandNeedsWork,
    "nearly-ready": t.bandNearly,
    ready: t.bandReady,
  } as const;
  return (
    <section>
      <h1 className="recent-title text-4xl font-bold">{t.recentTitle}</h1>
      <p className="mt-6 max-w-xl leading-relaxed text-[var(--quiet)]">{t.retentionNote} {t.privacy}</p>
      {audits.length === 0 ? (
        <p className="mt-8">{t.recentEmpty} <Link className="underline" href="/#try">{t.fatimaCta}</Link></p>
      ) : (
        <ul className="mt-8">
          {audits.map((audit) => (
            <li key={audit.id} className="border-t border-[var(--ink)]">
              <Link className="grid min-h-11 gap-1 py-4 sm:grid-cols-[1fr_auto]" href={`/audit/${audit.id}`}>
                <span>
                  <span className="block text-sm">{audit.mode === "demo" && audit.engine === "gemini" ? `${t.fictional} · Gemini` : audit.engine === "gemini" ? t.liveGemini : t.fallbackDemo}</span>
                  <span className="text-2xl font-bold">{audit.applicantName}</span>
                </span>
                <span dir="ltr">{audit.score} · {bands[bandOf(audit.score)]}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
