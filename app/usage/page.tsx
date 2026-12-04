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
      <h1 className="text-4xl font-bold">{t.usageTitle}</h1>
      <p className="mt-3 max-w-xl">{t.usageBody}</p>
      <p className="mt-4 font-bold" dir="ltr">{tokens.toLocaleString("en-GB")} tokens</p>
      {rows.length === 0 ? <p className="mt-6">{t.usageEmpty}</p> : (
        <table className="mono mt-6">
          <thead>
            <tr><th>Agent</th><th>Model</th><th>Calls</th><th>Tokens</th></tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={`${row.agent}-${row.model}`}>
                <td>{row.agent}</td>
                <td dir="ltr">{row.model}</td>
                <td dir="ltr">{row.calls}</td>
                <td dir="ltr">{row.totalTokens}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
