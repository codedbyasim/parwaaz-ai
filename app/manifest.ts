import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Parwaaz AI",
    short_name: "Parwaaz",
    description: "Visa file audit with Urdu audio for Pakistani applicants.",
    start_url: "/",
    display: "standalone",
    background_color: "#f3ecdf",
    theme_color: "#123532",
    lang: "en",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
