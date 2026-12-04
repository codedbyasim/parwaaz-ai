import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fatimaFile, hassanFile } from "../lib/fixtures";
import { renderPdf } from "../lib/pdf";
import { packetText, sampleDocuments } from "../lib/sample-format";

async function main() {
  const root = path.join(process.cwd(), "public", "samples");
  await mkdir(root, { recursive: true });

  for (const file of [fatimaFile(), hassanFile()]) {
    for (const doc of sampleDocuments(file)) {
      await writeFile(path.join(root, doc.filename), renderPdf(doc.lines));
    }
    await writeFile(path.join(root, `${file.id}-packet.txt`), packetText(file), "utf8");
  }

  console.log("Wrote sample packets to public/samples");
}

void main();
