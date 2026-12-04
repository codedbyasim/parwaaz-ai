"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { usePrefs } from "@/components/prefs";

export function ClearHistoryButton() {
  const { t } = usePrefs();
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function clearAll() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/audits", { method: "DELETE" });
      if (response.ok) {
        setConfirming(false);
        router.refresh();
        return;
      }
      setError(t.failed);
    } catch {
      setError(t.failed);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center gap-2">
        {!confirming ? (
          <button
            type="button"
            className="btn-line"
            onClick={() => setConfirming(true)}
          >
            <Trash2 className="size-4 shrink-0" aria-hidden="true" />
            <span>{t.clearHistory}</span>
          </button>
        ) : (
          <>
            <button
              type="button"
              className="btn"
              disabled={busy}
              onClick={() => void clearAll()}
            >
              {busy ? (
                <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden="true" />
              ) : (
                <Trash2 className="size-4 shrink-0" aria-hidden="true" />
              )}
              <span>{t.confirmClearHistory}</span>
            </button>
            <button
              type="button"
              className="btn-line"
              disabled={busy}
              onClick={() => {
                setConfirming(false);
                setError("");
              }}
            >
              <span>{t.cancelDelete}</span>
            </button>
          </>
        )}
      </div>
      {error ? (
        <p role="alert" className="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
