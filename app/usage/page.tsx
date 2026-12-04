import { usageTotals } from "@/lib/db/repository";
import { copy } from "@/lib/i18n";
import { parsePrefs } from "@/lib/prefs";
import { cookies } from "next/headers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function UsagePage() {
  const jar = await cookies();
  const t = copy[parsePrefs(jar.get("parwaaz")?.value).lang];
  const rows = await usageTotals().catch(() => []);
  const tokens = rows.reduce((sum, row) => sum + row.totalTokens, 0);
  return (
    <section>
      <h1 className="recent-title text-4xl font-bold">{t.usageTitle}</h1>
      <p className="mt-3 max-w-xl">{t.usageBody}</p>
      <p className="mt-4 font-bold" dir="ltr">{tokens.toLocaleString("en-US")} tokens</p>
      {rows.length === 0 ? <p className="mt-6">{t.usageEmpty}</p> : (
        <div className="mono mt-6" dir="ltr">
          {rows.map((row) => (
            <div key={`${row.agent}-${row.model}`} className="usage-row">
              <span><b>{t.usageAgent}</b> {row.agent}</span>
              <span><b>{t.usageModel}</b> {row.model}</span>
              <span><b>{t.usageCalls}</b> {row.calls}</span>
              <span><b>{t.usageTokens}</b> {row.totalTokens}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}