"use client";

import { createContext, useContext, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { copy, type Copy } from "@/lib/i18n";
import { parsePrefs, serializePrefs, type Prefs } from "@/lib/prefs";

interface PrefsApi {
  prefs: Prefs;
  t: Copy;
  setLang: (lang: Prefs["lang"]) => void;
  toggleHc: () => void;
  toggleLg: () => void;
}

const PrefsContext = createContext<PrefsApi | null>(null);

function apply(prefs: Prefs) {
  document.documentElement.lang = prefs.lang;
  document.documentElement.dir = prefs.lang === "ur" ? "rtl" : "ltr";
  document.documentElement.classList.toggle("hc", prefs.hc);
  document.documentElement.classList.toggle("lg", prefs.lg);
  document.cookie = `parwaaz=${serializePrefs(prefs)}; Path=/; Max-Age=31536000; SameSite=Lax`;
}

export function PrefsProvider({
  initial,
  children,
}: {
  initial?: string;
  children: React.ReactNode;
}) {
  const [prefs, setPrefs] = useState<Prefs>(() => parsePrefs(initial));
  const router = useRouter();
  const pathname = usePathname();
  const api = useMemo<PrefsApi>(
    () => ({
      prefs,
      t: copy[prefs.lang],
      setLang: (lang) => {
        const next = { ...prefs, lang, picked: true };
        setPrefs(next);
        apply(next);
        if (pathname === "/history" || pathname === "/usage") {
          router.refresh();
        }
      },
      toggleHc: () => {
        const next = { ...prefs, hc: !prefs.hc };
        setPrefs(next);
        apply(next);
      },
      toggleLg: () => {
        const next = { ...prefs, lg: !prefs.lg };
        setPrefs(next);
        apply(next);
      },
    }),
    [pathname, prefs, router],
  );
  return <PrefsContext.Provider value={api}>{children}</PrefsContext.Provider>;
}

export function usePrefs(): PrefsApi {
  const value = useContext(PrefsContext);
  if (!value) throw new Error("usePrefs must be used inside PrefsProvider");
  return value;
}
