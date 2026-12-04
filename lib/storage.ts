import { createHash } from "node:crypto";
import type { StoredDocument } from "@/lib/domain";

export async function describeUpload(name: string, bytes: Buffer, mime: string): Promise<StoredDocument> {
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  return { name, mime, sha256, bytes: bytes.length, storage: "memory" };
}
