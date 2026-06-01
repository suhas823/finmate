import * as pdfjsLib from "pdfjs-dist";
import workerSrc from "pdfjs-dist/build/pdf.worker.mjs?url";

pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc;

type PdfTextItem = { str: string; transform: number[] };

// Extracts text from a PDF, preserving line order using y-coordinates.
// Supports password-protected statements.
export async function extractPdfText(file: File, password?: string): Promise<string> {
  const buf = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buf, password: password || undefined }).promise;

  let out = "";
  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    const items = content.items as PdfTextItem[];

    // group items by y (row), then sort each row by x (left-to-right)
    const rows = new Map<number, { x: number; s: string }[]>();
    for (const it of items) {
      const s = (it.str ?? "").trim();
      if (!s) continue;
      const y = Math.round(it.transform[5]);
      if (!rows.has(y)) rows.set(y, []);
      rows.get(y)!.push({ x: it.transform[4], s: it.str });
    }
    const ys = [...rows.keys()].sort((a, b) => b - a); // top of page first
    for (const y of ys) {
      const line = rows.get(y)!.sort((a, b) => a.x - b.x).map((i) => i.s).join(" ").replace(/\s+/g, " ").trim();
      if (line) out += line + "\n";
    }
    out += "\n";
  }
  return out;
}
