import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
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
