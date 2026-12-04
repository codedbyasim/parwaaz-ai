import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  outputFileTracingIncludes: {
    "/": ["./drizzle/**/*"],
    "/history": ["./drizzle/**/*"],
    "/usage": ["./drizzle/**/*"],
    "/audit/[id]": ["./drizzle/**/*"],
    "/api/audits": ["./drizzle/**/*"],
    "/api/audits/[id]": ["./drizzle/**/*"],
    "/api/audits/[id]/report": ["./drizzle/**/*"],
    "/api/health": ["./drizzle/**/*"],
    "/api/tts": ["./drizzle/**/*"],
  },
  serverExternalPackages: [
    "@google-cloud/text-to-speech",
    "@google/genai",
    "@libsql/client",
    "postgres",
    "unpdf",
    "google-auth-library",
  ],
  async headers() {
    return [
      {
        source: "/images/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
};

export default nextConfig;
