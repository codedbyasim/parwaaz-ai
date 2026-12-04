import Link from "next/link";
import { listAudits } from "@/lib/db/repository";
import { bandOf } from "@/lib/domain";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bands = {
  "not-ready": "Not ready to file",
  "needs-work": "Needs work",
  "nearly-ready": "Nearly ready",
  ready: "Ready to review",
} as const;

export default async function HistoryPage() {
  const audits = await listAudits(100).catch(() => []);
  return (
    <section>
      <p className="kicker">The desk</p>
      <h1 className="display mt-3 text-5xl">Past readings</h1>
      <p className="mt-3 max-w-xl text-[var(--quiet)]">
        Every audit stored on this server, newest first. A demo fallback is marked. A live Gemini reading is marked too.
      </p>
      {audits.length === 0 ? (
        <p className="mt-8 border-t border-[var(--ink)] py-8 text-[var(--quiet)]">
          No file has been read on this desk yet.{" "}
          <Link className="underline underline-offset-4" href="/">
            Open a sample
          </Link>
          .
        </p>
      ) : (
        <div className="ledger mt-8">
          {audits.map((audit) => (
            <Link key={audit.id} href={`/audit/${audit.id}`}>
              <span className="text-sm font-semibold uppercase tracking-wide text-[var(--quiet)]">
                {audit.destination}
                <span className="mt-1 block normal-case tracking-normal">
                  {audit.engine === "gemini" ? "Live Gemini" : "Demo fallback"}
                </span>
              </span>
              <span className="display text-3xl">{audit.applicantName}</span>
              <span className="font-semibold" dir="ltr">
                {audit.score} · {bands[bandOf(audit.score)]}
              </span>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
