export type PdfFont = "F1" | "F2" | "F3" | "F4";

export function escapePdfText(value: string): string {
  return value
    .replace(/£/g, "GBP ")
    .replace(/€/g, "EUR ")
    .replace(/[–—]/g, "-")
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/×/g, "x")
    .replace(/·/g, "-")
    .replace(/[^\x20-\x7E]/g, "")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function sanitizeAscii(value: string): string {
  return value
    .replace(/£/g, "GBP ")
    .replace(/€/g, "EUR ")
    .replace(/[–—]/g, "-")
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/×/g, "x")
    .replace(/·/g, "-")
    .replace(/[^\x20-\x7E\r\n]/g, "");
}

function rgbValues(hex: string): string {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return `${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)}`;
}

export function estimateTextWidth(text: string, font: PdfFont, size: number): number {
  const ascii = sanitizeAscii(text);
  if (font === "F4") {
    return ascii.length * size * 0.6;
  }
  const boldBoost = font === "F2" ? 1.07 : 1;
  let units = 0;
  for (let i = 0; i < ascii.length; i += 1) {
    const ch = ascii[i];
    if ("iljtI1.,:;'`|! ".includes(ch)) units += 0.31;
    else if ("rf()-/[]".includes(ch)) units += 0.38;
    else if ("mwMW@%".includes(ch)) units += 0.86;
    else if (ch >= "A" && ch <= "Z") units += 0.69;
    else units += 0.54;
  }
  return units * size * boldBoost;
}

export function wrapPdfText(text: string, maxWidthPt: number, font: PdfFont, size: number): string[] {
  const clean = sanitizeAscii(text);
  if (!clean.trim()) return [];
  const paragraphs = clean.split(/\r?\n/);
  const out: string[] = [];
  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      out.push("");
      continue;
    }
    const words = trimmed.split(/\s+/);
    let line = "";
    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (estimateTextWidth(candidate, font, size) <= maxWidthPt) {
        line = candidate;
        continue;
      }
      if (line) {
        out.push(line);
        line = "";
      }
      if (estimateTextWidth(word, font, size) <= maxWidthPt) {
        line = word;
      } else {
        let chunk = "";
        for (const ch of word) {
          if (estimateTextWidth(chunk + ch, font, size) <= maxWidthPt) {
            chunk += ch;
          } else {
            if (chunk) out.push(chunk);
            chunk = ch;
          }
        }
        line = chunk;
      }
    }
    if (line) out.push(line);
  }
  return out;
}

export class PdfDoc {
  readonly pageWidth = 612;
  readonly pageHeight = 792;
  readonly marginLeft = 44;
  readonly marginRight = 44;
  readonly contentWidth = 524;
  readonly bottomLimit = 68;
  private pages: string[][] = [];
  private ops: string[] = [];
  y = 748;

  constructor() {
    this.pages.push(this.ops);
  }

  newPage(): void {
    this.ops = [];
    this.pages.push(this.ops);
    this.y = 748;
  }

  ensureSpace(heightPt: number): void {
    if (this.y - heightPt < this.bottomLimit) {
      this.newPage();
    }
  }

  fillBox(x: number, topY: number, width: number, height: number, hex: string): void {
    const bottomY = topY - height;
    this.ops.push(`${rgbValues(hex)} rg`, `${x.toFixed(2)} ${bottomY.toFixed(2)} ${width.toFixed(2)} ${height.toFixed(2)} re f`);
  }

  strokeBox(x: number, topY: number, width: number, height: number, hex: string, lineWidth = 0.75): void {
    const bottomY = topY - height;
    this.ops.push(
      `${lineWidth.toFixed(2)} w`,
      `${rgbValues(hex)} RG`,
      `${x.toFixed(2)} ${bottomY.toFixed(2)} ${width.toFixed(2)} ${height.toFixed(2)} re S`,
    );
  }

  drawLine(x1: number, y1: number, x2: number, y2: number, hex: string, lineWidth = 0.75): void {
    this.ops.push(
      `${lineWidth.toFixed(2)} w`,
      `${rgbValues(hex)} RG`,
      `${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S`,
    );
  }

  drawText(text: string, x: number, baselineY: number, font: PdfFont, size: number, hex: string): void {
    this.ops.push(
      "BT",
      `/${font} ${size.toFixed(1)} Tf`,
      `${rgbValues(hex)} rg`,
      `1 0 0 1 ${x.toFixed(2)} ${baselineY.toFixed(2)} Tm`,
      `(${escapePdfText(text)}) Tj`,
      "ET",
    );
  }

  drawRightText(text: string, rightX: number, baselineY: number, font: PdfFont, size: number, hex: string): void {
    const width = estimateTextWidth(text, font, size);
    this.drawText(text, Math.max(this.marginLeft, rightX - width), baselineY, font, size, hex);
  }

  drawLines(
    lines: string[],
    x: number,
    startBaselineY: number,
    font: PdfFont,
    size: number,
    leading: number,
    hex: string,
  ): number {
    let cursor = startBaselineY;
    for (const line of lines) {
      if (line) {
        this.drawText(line, x, cursor, font, size, hex);
      }
      cursor -= leading;
    }
    return cursor;
  }

  toUint8Array(footerLeft: string): Uint8Array {
    const total = this.pages.length;
    const finalizedStreams = this.pages.map((pageOps, index) => {
      const footerOps: string[] = [
        "0.75 w",
        `${rgbValues("#d5e0da")} RG`,
        `${this.marginLeft.toFixed(2)} 50.00 m ${(this.pageWidth - this.marginRight).toFixed(2)} 50.00 l S`,
        "BT",
        "/F1 8.0 Tf",
        `${rgbValues("#475569")} rg`,
        `1 0 0 1 ${this.marginLeft.toFixed(2)} 36.00 Tm`,
        `(${escapePdfText(footerLeft)}) Tj`,
        "ET",
      ];
      const pageLabel = `Page ${index + 1} of ${total}`;
      const labelWidth = estimateTextWidth(pageLabel, "F2", 8);
      footerOps.push(
        "BT",
        "/F2 8.0 Tf",
        `${rgbValues("#475569")} rg`,
        `1 0 0 1 ${(this.pageWidth - this.marginRight - labelWidth).toFixed(2)} 36.00 Tm`,
        `(${escapePdfText(pageLabel)}) Tj`,
        "ET",
      );
      return [...pageOps, ...footerOps].join("\n");
    });

    const objects = new Map<number, string>();
    objects.set(1, "<< /Type /Catalog /Pages 2 0 R >>");
    objects.set(3, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
    objects.set(4, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>");
    objects.set(5, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique >>");
    objects.set(6, "<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>");

    const pageIds: number[] = [];
    let nextId = 7;
    for (const stream of finalizedStreams) {
      const contentId = nextId++;
      const pageId = nextId++;
      pageIds.push(pageId);
      const length = Buffer.byteLength(stream, "latin1");
      objects.set(contentId, `<< /Length ${length} >>\nstream\n${stream}\nendstream`);
      objects.set(
        pageId,
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${this.pageWidth} ${this.pageHeight}] /Contents ${contentId} 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R /F4 6 0 R >> >> >>`,
      );
    }
    objects.set(2, `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >>`);

    let pdf = "%PDF-1.4\n";
    const offsets: number[] = [];
    for (let id = 1; id < nextId; id += 1) {
      offsets[id] = Buffer.byteLength(pdf, "latin1");
      pdf += `${id} 0 obj\n${objects.get(id)}\nendobj\n`;
    }
    const xref = Buffer.byteLength(pdf, "latin1");
    pdf += `xref\n0 ${nextId}\n`;
    pdf += "0000000000 65535 f \n";
    for (let id = 1; id < nextId; id += 1) {
      pdf += `${String(offsets[id]).padStart(10, "0")} 00000 n \n`;
    }
    pdf += `trailer\n<< /Size ${nextId} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
    return new Uint8Array(Buffer.from(pdf, "latin1"));
  }
}

function wrapLines(lines: string[], width: number): string[] {
  const wrapped: string[] = [];
  for (const line of lines) {
    let rest = line;
    if (rest.length <= width) {
      wrapped.push(rest);
      continue;
    }
    while (rest.length > width) {
      let cut = rest.lastIndexOf(" ", width);
      if (cut < 16) cut = width;
      wrapped.push(rest.slice(0, cut));
      rest = rest.slice(cut).trimStart();
    }
    if (rest) wrapped.push(rest);
  }
  return wrapped;
}

function pageStream(lines: string[]): string {
  const operations = ["BT", "/F1 9 Tf", "48 752 Td", "13 TL"];
  lines.forEach((line, index) => {
    const shown = `(${escapePdfText(line)}) Tj`;
    operations.push(index === 0 ? shown : `T* ${shown}`);
  });
  operations.push("ET");
  return operations.join("\n");
}

export function renderPdf(lines: string[]): Uint8Array {
  const wrapped = wrapLines(lines, 90);
  const pageLines: string[][] = [];
  const pageSize = 48;
  for (let index = 0; index < Math.max(wrapped.length, 1); index += pageSize) {
    pageLines.push(wrapped.slice(index, index + pageSize));
  }
  if (pageLines.length === 0) pageLines.push(["Empty page"]);

  const contentIds: number[] = [];
  const pageIds: number[] = [];
  let nextId = 4;
  for (let index = 0; index < pageLines.length; index += 1) {
    contentIds.push(nextId);
    nextId += 1;
    pageIds.push(nextId);
    nextId += 1;
  }

  const objects = new Map<number, string>();
  objects.set(1, "<< /Type /Catalog /Pages 2 0 R >>");
  objects.set(
    2,
    `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageLines.length} >>`,
  );
  objects.set(3, "<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>");

  pageLines.forEach((linesOnPage, index) => {
    const stream = pageStream(linesOnPage.length ? linesOnPage : [" "]);
    const length = Buffer.byteLength(stream);
    objects.set(
      contentIds[index],
      `<< /Length ${length} >>\nstream\n${stream}\nendstream`,
    );
    objects.set(
      pageIds[index],
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents ${contentIds[index]} 0 R /Resources << /Font << /F1 3 0 R >> >> >>`,
    );
  });

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  const count = nextId;
  for (let id = 1; id < count; id += 1) {
    offsets[id] = Buffer.byteLength(pdf);
    pdf += `${id} 0 obj\n${objects.get(id)}\nendobj\n`;
  }
  const xref = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${count}\n`;
  pdf += "0000000000 65535 f \n";
  for (let id = 1; id < count; id += 1) {
    pdf += `${String(offsets[id]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new TextEncoder().encode(pdf);
}
