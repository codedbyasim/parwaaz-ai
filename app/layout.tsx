import type { Metadata, Viewport } from "next";
import { Fraunces, IBM_Plex_Mono, Noto_Naskh_Arabic, Public_Sans } from "next/font/google";
import { cookies } from "next/headers";
import { PrefsProvider } from "@/components/prefs";
import { ServiceWorker, Shell } from "@/components/shell";
import { parsePrefs } from "@/lib/prefs";
import "./globals.css";

const display = Fraunces({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
});

const sans = Public_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-public",
});

const urdu = Noto_Naskh_Arabic({
  subsets: ["arabic"],
  weight: ["400", "600", "700"],
  variable: "--font-urdu-family",
});

const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-plex",
});

export const metadata: Metadata = {
  title: {
    default: "Parwaaz",
    template: "%s · Parwaaz",
  },
  description:
    "A visa-file desk for Pakistani students going abroad. A Gemini agent reads the packet. The checks are deterministic. The briefing is in plain Urdu.",
  applicationName: "Parwaaz",
  appleWebApp: { capable: true, title: "Parwaaz", statusBarStyle: "default" },
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = {
  themeColor: "#1b3a2f",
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
      className={`${display.variable} ${sans.variable} ${urdu.variable} ${mono.variable}${prefs.hc ? " hc" : ""}${prefs.lg ? " lg" : ""}`}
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
