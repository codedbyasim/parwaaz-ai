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
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    try {
      const { put } = await import("@vercel/blob");
      await put(`audits/${sha256}/${safe}`, bytes, {
        access: "private",
        contentType: mime,
        token: process.env.BLOB_READ_WRITE_TOKEN,
      });
      return { name, mime, sha256, bytes: bytes.length, storage: "vercel" };
    } catch (error) {
      console.error("Blob upload failed, storing locally", error);
    }
  }
  const dir = path.join(dataDir(), "uploads", sha256);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, safe), bytes);
  return { name, mime, sha256, bytes: bytes.length, storage: "local" };
}
