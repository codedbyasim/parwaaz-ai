"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePrefs } from "@/components/prefs";

export function Shell({ children }: { children: React.ReactNode }) {
  const { t, prefs, setLang, toggleHc, toggleLg } = usePrefs();
  return (
    <>
      <a className="skip" href="#content">
        {t.skip}
      </a>
      <header className="site-header sticky top-0 z-40 border-b-4 border-[#f0c27a] bg-[#123532] text-[#fffaf3]">
        <div className="mx-auto w-full max-w-3xl px-4 py-2">
          <Link href="/" className="inline-flex min-h-11 items-baseline gap-2 leading-tight">
            <span className="font-[family-name:var(--font-urdu)] text-2xl text-[#f0c27a]" lang="ur">
              پرواز
            </span>
            <span className="text-sm font-bold tracking-wide">{t.tagline}</span>
          </Link>
          <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
            <div className="flex shrink-0 overflow-hidden rounded-xl border-2 border-[#fffaf3]" role="group" aria-label={`${t.langEn} / ${t.langUr}`}>
              <button
                type="button"
                className={`min-h-11 min-w-11 shrink-0 px-3 text-sm font-bold ${prefs.lang === "en" ? "bg-[#fffaf3] text-[#123532]" : ""}`}
                aria-pressed={prefs.lang === "en"}
                aria-label={t.langEn}
                onClick={() => setLang("en")}
              >
                EN
              </button>
              <button
                type="button"
                className={`min-h-11 min-w-11 shrink-0 px-3 text-sm font-bold ${prefs.lang === "ur" ? "bg-[#fffaf3] text-[#123532]" : ""}`}
                aria-pressed={prefs.lang === "ur"}
                aria-label={t.langUr}
                onClick={() => setLang("ur")}
              >
                اردو
              </button>
            </div>
            <button
              type="button"
              className="min-h-11 min-w-11 shrink-0 rounded-xl border-2 border-[#fffaf3] px-3 text-sm font-bold"
              aria-pressed={prefs.hc}
              aria-label={t.contrast}
              onClick={toggleHc}
            >
              ◐
            </button>
            <button
              type="button"
              className="min-h-11 min-w-11 shrink-0 rounded-xl border-2 border-[#fffaf3] px-3 text-sm font-bold"
              aria-pressed={prefs.lg}
              aria-label={t.textSize}
              onClick={toggleLg}
            >
              A+
            </button>
          </div>
        </div>
      </header>
      <main id="content" className="mx-auto w-full max-w-3xl px-4 py-6">
        {children}
      </main>
      <footer className="border-t-2 border-[#cbbba4] bg-[#fffdf8]">
        <p className="mx-auto max-w-3xl px-4 py-6 text-base leading-relaxed">{t.footer}</p>
      </footer>
    </>
  );
}

export function ServiceWorker() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
  }, []);
  return null;
}
