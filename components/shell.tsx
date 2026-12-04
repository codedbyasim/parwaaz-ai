"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { BrandMark } from "@/components/graphics";
import { usePrefs } from "@/components/prefs";

export function Shell({ children }: { children: React.ReactNode }) {
  const { t, prefs, setLang, toggleHc, toggleLg } = usePrefs();
  const helpRef = useRef<HTMLDialogElement>(null);
  return (
    <>
      <a className="skip" href="#content">{t.skip}</a>
      <header className="mast">
        <div className="wrap flex flex-wrap items-center justify-between gap-2 py-2">
          <Link href="/" className="inline-flex min-h-12 items-center gap-2">
            <BrandMark />
            <span>
              <span className="nast text-2xl text-[var(--green)]" lang="ur">پرواز</span>
              <span className="roman block">{t.tagline}</span>
            </span>
          </Link>
          <nav className="flex max-w-full flex-wrap items-center justify-end gap-2" aria-label={t.tagline}>
            <Link className="btn-line" href="/history">{t.historyLink}</Link>
            <button type="button" className="btn-line" onClick={() => helpRef.current?.showModal()}>{t.help}</button>
            <button type="button" className="choice border border-[var(--line)]" aria-pressed={prefs.lang === "ur"} onClick={() => setLang(prefs.lang === "ur" ? "en" : "ur")}>
              {prefs.lang === "ur" ? "English" : "اردو"}
            </button>
            <button type="button" className="choice border border-[var(--line)]" aria-pressed={prefs.hc} onClick={toggleHc}>{t.contrast}</button>
            <button type="button" className="choice border border-[var(--line)]" aria-pressed={prefs.lg} onClick={toggleLg}>A+</button>
          </nav>
        </div>
      </header>
      <main id="content" className="wrap py-4 pb-8">{children}</main>
      <footer className="border-t border-[var(--line)]">
        <p className="wrap py-6 text-sm leading-relaxed text-[var(--quiet)]">
          {t.footer} <Link className="underline" href="/usage">{t.techDetails}</Link>
        </p>
      </footer>
      <dialog ref={helpRef} className="card m-auto w-[min(32rem,calc(100%-32px))]" aria-labelledby="help-title">
        <h2 id="help-title" className="text-2xl font-bold">{t.help}</h2>
        <dl className="mt-4 grid gap-4">
          <div><dt className="font-bold">{t.faq1q}</dt><dd>{t.faq1a}</dd></div>
          <div><dt className="font-bold">{t.faq2q}</dt><dd>{t.faq2a}</dd></div>
          <div><dt className="font-bold">{t.faq3q}</dt><dd>{t.faq3a}</dd></div>
        </dl>
        <p className="roman mt-3" dir="ltr">{t.cnicSample}</p>
        <form method="dialog" className="mt-4">
          <button className="btn" type="submit">{t.backStep}</button>
        </form>
      </dialog>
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
