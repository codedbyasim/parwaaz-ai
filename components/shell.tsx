"use client";

import { useEffect } from "react";
import Link from "next/link";
import { BrandMark } from "@/components/graphics";
import { usePrefs } from "@/components/prefs";

export function Shell({ children }: { children: React.ReactNode }) {
  const { t, prefs, setLang, toggleHc, toggleLg } = usePrefs();
  return (
    <>
      <a className="skip" href="#content">
        {t.skip}
      </a>
      <header className="mast">
        <div className="wrap flex flex-wrap items-center justify-between gap-4 py-2">
          <Link href="/" className="inline-flex min-h-11 items-center gap-3">
            <BrandMark />
            <span>
              <span className="word" lang="ur">پرواز</span>
              <span className="block text-sm">{t.tagline}</span>
            </span>
          </Link>
          <nav className="flex flex-wrap items-center gap-2" aria-label={t.tagline}>
            <Link className="btn-line" href="/history">{t.historyLink}</Link>
            <Link className="btn-line" href="/usage">{t.usageTitle}</Link>
            <span role="group" aria-label={`${t.langEn} / ${t.langUr}`} className="inline-flex">
              <button type="button" className="choice border border-[var(--ink)]" aria-pressed={prefs.lang === "en"} onClick={() => setLang("en")}>EN</button>
              <button type="button" className="choice border border-s-0 border-[var(--ink)]" aria-pressed={prefs.lang === "ur"} onClick={() => setLang("ur")}>اردو</button>
            </span>
            <button type="button" className="choice border border-[var(--ink)]" aria-pressed={prefs.hc} onClick={toggleHc}>{t.contrast}</button>
            <button type="button" className="choice border border-[var(--ink)]" aria-pressed={prefs.lg} onClick={toggleLg}>{t.textSize}</button>
          </nav>
        </div>
      </header>
      <main id="content" className="wrap py-8">{children}</main>
      <footer className="border-t border-[var(--line)]">
        <p className="wrap py-8 text-sm leading-relaxed text-[var(--quiet)]">{t.footer}</p>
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
