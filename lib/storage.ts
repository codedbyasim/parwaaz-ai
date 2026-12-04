import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { StoredDocument } from "@/lib/domain";
import { dataDir } from "@/lib/data-dir";

export async function storeUpload(
  name: string,
  bytes: Buffer,
  mime: string,
): Promise<StoredDocument> {
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const safe = name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80) || "document";
  const record = { name, mime, sha256, bytes: bytes.length };
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    try {
      const { put } = await import("@vercel/blob");
      await put(`audits/${sha256}/${safe}`, bytes, {
        access: "private",
        contentType: mime,
        token: process.env.BLOB_READ_WRITE_TOKEN,
      });
      return { ...record, storage: "vercel" };
    } catch (error) {
      console.error("Blob upload failed", error instanceof Error ? error.message : "upload failed");
    }
  }
  // Serverless Postgres has no durable disk. The audit already holds the bytes.
  if (process.env.DATABASE_URL) {
    return { ...record, storage: "memory" };
  }
  const dir = path.join(dataDir(), "uploads", sha256);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, safe), bytes);
  return { ...record, storage: "local" };
}
