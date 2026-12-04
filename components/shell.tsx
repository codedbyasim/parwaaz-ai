"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BrandMark } from "@/components/graphics";
import { usePrefs } from "@/components/prefs";

export function Shell({ children }: { children: React.ReactNode }) {
  const { t, prefs, setLang, toggleHc, toggleLg } = usePrefs();
  const [helpOpen, setHelpOpen] = useState(false);
  return (
    <>
      <a className="skip" href="#content">{t.skip}</a>
      <header className="mast">
        <div className="wrap mast-row">
          <Link href="/" className="inline-flex min-h-10 items-center gap-2">
            <BrandMark />
            <span className="nast text-xl text-[var(--green)]" lang="ur">پرواز</span>
          </Link>
          <nav className="mast-nav" aria-label={t.tagline}>
            <Link className="chip" href="/history">{t.historyLink}</Link>
            <button type="button" className="chip" aria-expanded={helpOpen} onClick={() => setHelpOpen((open) => !open)}>{t.help}</button>
            <button type="button" className="chip" aria-pressed={prefs.lang === "ur"} onClick={() => setLang(prefs.lang === "ur" ? "en" : "ur")}>
              {prefs.lang === "ur" ? "EN" : "اردو"}
            </button>
            <details className="more">
              <summary className="chip">Aa</summary>
              <div className="more-panel">
                <button type="button" className="chip" aria-pressed={prefs.hc} onClick={toggleHc}>{t.contrast}</button>
                <button type="button" className="chip" aria-pressed={prefs.lg} onClick={toggleLg}>A+</button>
              </div>
            </details>
          </nav>
        </div>
      </header>
      {helpOpen && (
        <section className="wrap help-sheet" role="dialog" aria-labelledby="help-title">
          <h2 id="help-title" className="text-2xl font-bold">{t.help}</h2>
          <div className="mt-4 grid gap-6">
            <div><p className="font-bold">{t.faq1q}</p><p className="mt-3">{t.faq1a}</p><p className="cnic-sample mt-3" dir="ltr"><bdi>{t.cnicSample}</bdi></p></div>
            <div><p className="font-bold">{t.faq2q}</p><p className="mt-2">{t.faq2a}</p></div>
            <div><p className="font-bold">{t.faq3q}</p><p className="mt-2">{t.faq3a}</p></div>
          </div>
          <button className="btn mt-4" type="button" onClick={() => setHelpOpen(false)}>{t.backStep}</button>
        </section>
      )}
      <main id="content" className="wrap page-pad py-4">{children}</main>
      <footer className="border-t border-[var(--line)]">
        <p className="wrap py-6 text-sm leading-relaxed text-[var(--quiet)]">
          {t.footer} <Link className="underline" href="/usage">{t.techDetails}</Link>
        </p>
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
