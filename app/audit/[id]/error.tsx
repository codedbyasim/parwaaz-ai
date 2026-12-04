"use client";

import Link from "next/link";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { usePrefs } from "@/components/prefs";

export default function AuditError({ reset }: { error: Error; reset: () => void }) {
  const { t } = usePrefs();
  return (
    <div role="alert" className="card grid gap-4">
      <h1 className="text-3xl font-bold sm:text-4xl">{t.missingTitle}</h1>
      <p className="max-w-xl">{t.failed} {t.recovery}</p>
      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn" onClick={reset}>
          <RotateCcw className="size-4 shrink-0" aria-hidden="true" />
          <span>{t.tryAgain}</span>
        </button>
        <Link className="btn-line" href="/">
          <ArrowLeft className="size-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
          <span>{t.backStep}</span>
        </Link>
      </div>
    </div>
  );
}
