import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible, Geist_Mono, Noto_Naskh_Arabic } from "next/font/google";
import { cookies } from "next/headers";
import { PrefsProvider } from "@/components/prefs";
import { ServiceWorker, Shell } from "@/components/shell";
import { parsePrefs } from "@/lib/prefs";
import "./globals.css";

const sans = Atkinson_Hyperlegible({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-atkinson",
});

const urdu = Noto_Naskh_Arabic({
  subsets: ["arabic"],
  weight: ["400", "700"],
  variable: "--font-urdu-family",
});

const mono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
});

export const metadata: Metadata = {
  title: {
    default: "Parwaaz AI",
    template: "%s · Parwaaz AI",
  },
  description:
    "A visa-file audit for Pakistani applicants. A Gemini agent reads the documents, deterministic checks flag money parking, mismatched names and short funds, and plain Urdu audio explains the fixes.",
  applicationName: "Parwaaz AI",
  appleWebApp: { capable: true, title: "Parwaaz", statusBarStyle: "default" },
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = {
  themeColor: "#123532",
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
