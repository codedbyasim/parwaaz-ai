"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Contrast, Cpu, HelpCircle, History, Languages, Type, X, ZoomIn } from "lucide-react";
import { BrandMark } from "@/components/graphics";
import { usePrefs } from "@/components/prefs";

export function Shell({ children }: { children: React.ReactNode }) {
  const { t, prefs, setLang, toggleHc, toggleLg } = usePrefs();
  const [helpOpen, setHelpOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!helpOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setHelpOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [helpOpen]);

  useEffect(() => {
    if (!moreOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(event.target as Node)) {
        setMoreOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMoreOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [moreOpen]);

  return (
    <>
      <a className="skip" href="#content">{t.skip}</a>
      <header className="mast">
        <div className="wrap mast-row">
          <Link href="/" className="inline-flex min-h-10 min-w-0 items-center gap-2 no-underline">
            <BrandMark size={38} decorative />
            <span className="flex min-w-0 items-baseline gap-2">
              <span className="nast truncate text-xl text-[var(--green)]" lang="ur">پرواز</span>
              <span className="hidden text-base font-bold tracking-tight text-[var(--ink)] sm:inline">Parwaaz</span>
            </span>
          </Link>
          <nav className="mast-nav" aria-label={t.tagline}>
            <Link className="chip" href="/history">
              <History className="size-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">{t.historyLink}</span>
              <span className="sr-only sm:hidden">{t.historyLink}</span>
            </Link>
            <button
              type="button"
              className="chip"
              aria-expanded={helpOpen}
              onClick={() => setHelpOpen((open) => !open)}
            >
              <HelpCircle className="size-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">{t.help}</span>
              <span className="sr-only sm:hidden">{t.help}</span>
            </button>
            <button
              type="button"
              className="chip"
              aria-pressed={prefs.lang === "ur"}
              onClick={() => setLang(prefs.lang === "ur" ? "en" : "ur")}
            >
              <Languages className="size-4 shrink-0" aria-hidden="true" />
              <span>{prefs.lang === "ur" ? "EN" : "اردو"}</span>
            </button>
            <div className="more" ref={moreRef}>
              <button
                type="button"
                className="chip"
                aria-expanded={moreOpen}
                aria-haspopup="true"
                aria-label={`${t.contrast} / ${t.textSize}`}
                onClick={() => setMoreOpen((open) => !open)}
              >
                <Type className="size-4 shrink-0" aria-hidden="true" />
                <span>{t.textMenu}</span>
              </button>
              {moreOpen ? (
                <div className="more-panel">
                  <button
                    type="button"
                    className="chip justify-start"
                    aria-pressed={prefs.hc}
                    onClick={() => {
                      toggleHc();
                      setMoreOpen(false);
                    }}
                  >
                    <Contrast className="size-4 shrink-0" aria-hidden="true" />
                    <span>{t.contrast}</span>
                  </button>
                  <button
                    type="button"
                    className="chip justify-start"
                    aria-pressed={prefs.lg}
                    onClick={() => {
                      toggleLg();
                      setMoreOpen(false);
                    }}
                  >
                    <ZoomIn className="size-4 shrink-0" aria-hidden="true" />
                    <span>
                      {prefs.lang === "ur" ? t.largerTextBtn : `${t.largerTextBtn} (${t.textSize})`}
                    </span>
                  </button>
                </div>
              ) : null}
            </div>
          </nav>
        </div>
      </header>
      {helpOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) setHelpOpen(false);
          }}
        >
          <section
            className="card max-h-[85vh] w-full max-w-xl overflow-y-auto"
            role="dialog"
            aria-modal="true"
            aria-labelledby="help-title"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 id="help-title" className="text-2xl font-bold">{t.help}</h2>
              <button
                type="button"
                className="chip"
                aria-label={t.backStep}
                onClick={() => setHelpOpen(false)}
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
            <div className="mt-4 grid gap-5">
              <div>
                <p className="font-bold">{t.faq1q}</p>
                <p className="mt-2">{t.faq1a}</p>
                <p className="cnic-sample mt-2" dir="ltr"><bdi>{t.cnicSample}</bdi></p>
              </div>
              <div>
                <p className="font-bold">{t.faq2q}</p>
                <p className="mt-2">{t.faq2a}</p>
              </div>
              <div>
                <p className="font-bold">{t.faq3q}</p>
                <p className="mt-2">{t.faq3a}</p>
              </div>
            </div>
            <button className="btn mt-5" type="button" onClick={() => setHelpOpen(false)}>
              {t.backStep}
            </button>
          </section>
        </div>
      ) : null}
      <main id="content" className="wrap page-pad py-5">{children}</main>
      <footer className="border-t border-[var(--line)]">
        <div className="wrap flex flex-wrap items-center justify-between gap-3 py-6 text-sm leading-relaxed text-[var(--quiet)]">
          <p>{t.footer}</p>
          <Link className="inline-flex items-center gap-1.5 font-bold underline" href="/usage">
            <Cpu className="size-4 shrink-0" aria-hidden="true" />
            <span>{t.techDetails}</span>
          </Link>
        </div>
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
