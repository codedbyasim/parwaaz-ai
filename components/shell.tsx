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
      <header className="mast sticky top-0 z-40 border-b border-[var(--ink)] bg-[var(--paper)]">
        <div className="desk flex flex-wrap items-end justify-between gap-x-8 gap-y-2 py-3">
          <Link href="/" className="inline-flex min-h-11 flex-col justify-center leading-none">
            <span className="display text-[2rem] text-[var(--green)]" lang="ur">
              پرواز
            </span>
            <span className="mt-1 text-xs font-semibold tracking-[0.16em] uppercase">{t.tagline}</span>
          </Link>
          <nav className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm font-semibold" aria-label={t.tagline}>
            <Link href="/history" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">
              {t.historyLink}
            </Link>
            <span className="inline-flex overflow-hidden border border-[var(--ink)]" role="group" aria-label={`${t.langEn} / ${t.langUr}`}>
              <button
                type="button"
                className={`min-h-11 px-3 ${prefs.lang === "en" ? "bg-[var(--ink)] text-[var(--paper)]" : ""}`}
                aria-pressed={prefs.lang === "en"}
                aria-label={t.langEn}
                onClick={() => setLang("en")}
              >
                EN
              </button>
              <button
                type="button"
                className={`min-h-11 border-s border-[var(--ink)] px-3 ${prefs.lang === "ur" ? "bg-[var(--ink)] text-[var(--paper)]" : ""}`}
                aria-pressed={prefs.lang === "ur"}
                aria-label={t.langUr}
                onClick={() => setLang("ur")}
              >
                اردو
              </button>
            </span>
            <button type="button" className="min-h-11 underline-offset-4 hover:underline" aria-pressed={prefs.hc} onClick={toggleHc}>
              {t.contrast}
            </button>
            <button type="button" className="min-h-11 underline-offset-4 hover:underline" aria-pressed={prefs.lg} aria-label={t.textSize} onClick={toggleLg}>
              A+
            </button>
          </nav>
        </div>
      </header>
      <main id="content" className="desk py-8 md:py-12">
        {children}
      </main>
      <footer className="border-t border-[var(--rule)]">
        <p className="desk py-8 text-sm leading-relaxed text-[var(--quiet)]">{t.footer}</p>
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
