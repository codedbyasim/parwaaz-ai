export interface Prefs {
  lang: "en" | "ur";
  hc: boolean;
  lg: boolean;
}

export function parsePrefs(value?: string): Prefs {
  const parts = new Set((value ?? "").split("."));
  return {
    lang: parts.has("ur") ? "ur" : "en",
    hc: parts.has("hc"),
    lg: parts.has("lg"),
  };
}

export function serializePrefs(prefs: Prefs): string {
  return [prefs.lang, prefs.hc ? "hc" : "", prefs.lg ? "lg" : ""].filter(Boolean).join(".");
}
