import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export function dataDir(): string {
  const preferred = process.env.DATA_DIR || path.join(process.cwd(), "data");
  try {
    fs.mkdirSync(preferred, { recursive: true });
    const probe = path.join(preferred, ".write-probe");
    fs.writeFileSync(probe, "ok");
    fs.unlinkSync(probe);
    return preferred;
  } catch {
    const fallback = path.join(os.tmpdir(), "parwaaz");
    fs.mkdirSync(fallback, { recursive: true });
    return fallback;
  }
}
