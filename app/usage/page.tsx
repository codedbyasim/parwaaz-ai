import Link from "next/link";
import { cookies } from "next/headers";
import { ArrowLeft, Cpu } from "lucide-react";
import { usageTotals } from "@/lib/db/repository";
import { copy } from "@/lib/i18n";
import { parsePrefs } from "@/lib/prefs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function UsagePage() {
  const jar = await cookies();
  const t = copy[parsePrefs(jar.get("parwaaz")?.value).lang];
  const rows = await usageTotals().catch(() => []);
  const tokens = rows.reduce((sum, row) => sum + row.totalTokens, 0);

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
          <Cpu className="size-7 shrink-0 text-[var(--green)]" aria-hidden="true" />
          <span>{t.usageTitle}</span>
        </h1>
        <p className="max-w-xl text-[var(--quiet)]">{t.usageBody}</p>
        <p className="badge-pill w-fit">
          <bdi dir="ltr">{tokens.toLocaleString("en-US")}</bdi> {t.usageTokens.toLowerCase()}
        </p>
      </div>
      {rows.length === 0 ? (
        <p className="card">{t.usageEmpty}</p>
      ) : (
        <div className="card mono" dir="ltr">
          {rows.map((row) => (
            <div key={`${row.agent}-${row.model}`} className="usage-row first:border-t-0">
              <span><b>{t.usageAgent}</b> {row.agent}</span>
              <span><b>{t.usageModel}</b> {row.model}</span>
              <span><b>{t.usageCalls}</b> <bdi dir="ltr">{row.calls}</bdi></span>
              <span><b>{t.usageTokens}</b> <bdi dir="ltr">{row.totalTokens}</bdi></span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
