function escapePdfText(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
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
