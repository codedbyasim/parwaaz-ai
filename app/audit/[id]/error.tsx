"use client";

import { usePrefs } from "@/components/prefs";

export default function AuditError({ reset }: { error: Error; reset: () => void }) {
  const { t } = usePrefs();
  return (
    <div role="alert">
      <h1 className="text-4xl font-bold">{t.missingTitle}</h1>
      <p className="mt-3 max-w-xl">{t.failed} {t.recovery}</p>
      <button type="button" className="btn mt-6" onClick={reset}>{t.confirmDelete ? "Try again" : "Try again"}</button>
    </div>
  );
}
