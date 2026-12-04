import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingIncludes: {
    "/": ["./drizzle/**/*"],
    "/history": ["./drizzle/**/*"],
    "/audit/[id]": ["./drizzle/**/*"],
    "/api/audits": ["./drizzle/**/*"],
    "/api/audits/[id]": ["./drizzle/**/*"],
    "/api/health": ["./drizzle/**/*"],
  },
  serverExternalPackages: [
    "@google-cloud/text-to-speech",
    "@google/genai",
    "@libsql/client",
    "postgres",
    "unpdf",
    "google-auth-library",
  ],
};

export default nextConfig;
