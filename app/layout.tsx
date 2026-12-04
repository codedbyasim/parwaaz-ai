import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible, IBM_Plex_Mono, Noto_Nastaliq_Urdu } from "next/font/google";
import { cookies } from "next/headers";
import { PrefsProvider } from "@/components/prefs";
import { ServiceWorker, Shell } from "@/components/shell";
import { parsePrefs } from "@/lib/prefs";
import "./globals.css";

const sans = Atkinson_Hyperlegible({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-sans-family",
  display: "swap",
});

const urdu = Noto_Nastaliq_Urdu({
  subsets: ["arabic"],
  weight: ["400", "700"],
  variable: "--font-urdu-family",
  display: "swap",
  preload: false,
  adjustFontFallback: true,
});

const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono-family",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: {
    default: "Parwaaz · Global Visa File Audit",
    template: "%s · Parwaaz",
  },
  description:
    "A visa-file audit desk for every Pakistani going abroad — study, visit, work, or family across the UK, Europe, Canada, USA, Australia, UAE/Gulf, and worldwide. Deterministic checks with a plain Urdu briefing.",
  applicationName: "Parwaaz",
  appleWebApp: { capable: true, title: "Parwaaz", statusBarStyle: "default" },
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = {
  themeColor: "#0c4a32",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const jar = await cookies();
  const raw = jar.get("parwaaz")?.value;
  const prefs = parsePrefs(raw);
  return (
    <html
      lang={prefs.lang}
      dir={prefs.lang === "ur" ? "rtl" : "ltr"}
      className={`${sans.variable} ${urdu.variable} ${mono.variable}${prefs.hc ? " hc" : ""}${prefs.lg ? " lg" : ""}`}
    >
      <body className="min-h-screen antialiased">
        <PrefsProvider initial={raw}>
          <Shell>{children}</Shell>
        </PrefsProvider>
        <ServiceWorker />
      </body>
    </html>
  );
}
