// Text of an uploaded PDF, with the place of each word on its page (FR-1-3). Works on a document opened by PDF.js.
import type { PDFDocumentProxy } from "pdfjs-dist";

export type Box = [left: number, top: number, width: number, height: number]; // % of the page
interface Chunk { start: number; text: string; line: number; x: number; w: number; y: number; h: number }
export interface PageText { n: number; width: number; height: number; title: string; text: string; /** The text with the line breaks inside a paragraph as spaces; same length. */ flow: string; chunks: Chunk[]; scan: boolean }

const MIN_CHARS = 50; // FR-1-4: fewer characters of text means the page is an image

/** Arabic-Indic digits, spaces and quotes in one form. Every character keeps its place. */
export const plain = (text: string): string =>
  text.replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x660)).replace(/[\u00a0\u2000-\u200a\u202f]/g, " ").replace(/[‘’]/g, "'");

// Rough widths of the letters in a proportional font, to place a word inside its run of text.
const widthOf = (c: string): number => (/[iljtfI.,:;'|!()[\]\s/-]/.test(c) ? 0.3 : /[mwMW@%]/.test(c) ? 0.87 : /[A-Z&]/.test(c) ? 0.69 : 0.54);
const measure = (text: string): number => [...text].reduce((sum, c) => sum + widthOf(c), 0);

interface Run { text: string; x: number; y: number; w: number; h: number }

/** A wide gap between two runs separates two cells of a table. */
const isCellGap = (gap: number, run: Run): boolean => gap > 0.9 * run.h;
const isRow = (line: Run[]): boolean => {
  const runs = [...line].sort((a, b) => a.x - b.x);
  return runs.some((run, i) => { const last = runs[i - 1]; return !!last && isCellGap(run.x - last.x - last.w, run); });
};
/** The next line belongs to the same paragraph: same size of text, normal line spacing, and no table row. */
function goesOn(line: Run[], next: Run[]): boolean {
  const [a] = line, [b] = next;
  return !!a && !!b && Math.abs(a.h - b.h) < 0.5 && b.y - a.y < 1.7 * a.h && !isRow(line) && !isRow(next);
}

function pageText(n: number, width: number, height: number, runs: Run[]): PageText {
  // Runs with the same baseline are one line, whatever order the file has them in.
  const lines: Run[][] = [];
  for (const run of [...runs].sort((a, b) => a.y - b.y)) {
    const last = lines.at(-1), base = last?.[0];
    if (last && base && run.y - base.y < 0.45 * Math.min(run.h, base.h)) last.push(run);
    else lines.push([run]);
  }
  let text = "";
  const breaks: number[] = []; // where a paragraph goes on in the next line
  const chunks: Chunk[] = [];
  lines.forEach((line, at) => {
    if (at) {
      if (goesOn(lines[at - 1] ?? [], line)) breaks.push(text.length);
      text += "\n";
    }
    let end = Number.NaN;
    for (const run of line.sort((a, b) => a.x - b.x)) {
      const gap = run.x - end;
      if (isCellGap(gap, run)) text += "\t";
      else if (gap > 0.12 * run.h || (!Number.isNaN(end) && /^\s/.test(run.text))) text += " ";
      const full = measure(run.text) || 1;
      for (const m of run.text.matchAll(/\S+/g)) {
        if (m.index && /\s/.test(run.text[m.index - 1] ?? "") && !/\s$/.test(text)) text += " ";
        chunks.push({ start: text.length, text: m[0], line: at, x: run.x + (measure(run.text.slice(0, m.index)) / full) * run.w, w: (measure(m[0]) / full) * run.w, y: run.y, h: run.h });
        text += m[0];
      }
      end = run.x + run.w - (/\s$/.test(run.text) ? 0.3 * run.h : 0);
    }
  });
  const heading = lines.reduce<Run[]>((best, line) => ((line[0]?.h ?? 0) > (best[0]?.h ?? 0) + 0.5 ? line : best), []);
  const title = heading.map((r) => r.text).join("").replace(/\s+/g, " ").trim().slice(0, 60);
  const scan = text.replace(/\s/g, "").length < MIN_CHARS;
  const flow = [...breaks].reverse().reduce((t, i) => `${t.slice(0, i)} ${t.slice(i + 1)}`, plain(text));
  return { n, width, height, title: scan ? `Page ${n}` : title, text: plain(text), flow, chunks, scan };
}

export async function readPages(doc: PDFDocumentProxy, onPage?: (n: number, total: number) => void): Promise<PageText[]> {
  const pages: PageText[] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    onPage?.(n, doc.numPages);
    const page = await doc.getPage(n);
    const { width, height, transform: v } = page.getViewport({ scale: 1 });
    const [va = 1, vb = 0, vc = 0, vd = 1, ve = 0, vf = 0] = v as number[];
    const runs: Run[] = [];
    for (const item of (await page.getTextContent()).items) {
      if (!("str" in item) || !item.str.trim()) continue;
      const [a = 0, b = 0, c = 0, d = 0, e = 0, f = 0] = item.transform as number[];
      // Text that is not level on the page, such as a watermark, is left out.
      if (Math.abs(vb * a + vd * b) > 0.1 * Math.abs(va * a + vc * b)) continue;
      runs.push({ text: item.str, x: va * e + vc * f + ve, y: vb * e + vd * f + vf, w: item.width, h: Math.hypot(c, d) });
    }
    pages.push(pageText(n, width, height, runs));
    page.cleanup();
  }
  return pages;
}

/** One box per line for the characters from start to end. */
export function boxesOf(page: PageText, start: number, end: number): Box[] {
  const lines = new Map<number, [x1: number, x2: number, top: number, bottom: number]>();
  for (const c of page.chunks) {
    const from = Math.max(0, start - c.start), to = Math.min(c.text.length, end - c.start);
    if (from >= to) continue;
    const full = measure(c.text) || 1;
    const x1 = c.x + (measure(c.text.slice(0, from)) / full) * c.w, x2 = c.x + (measure(c.text.slice(0, to)) / full) * c.w;
    const top = c.y - 0.8 * c.h, bottom = c.y + 0.24 * c.h, old = lines.get(c.line);
    lines.set(c.line, old ? [Math.min(old[0], x1), Math.max(old[1], x2), Math.min(old[2], top), Math.max(old[3], bottom)] : [x1, x2, top, bottom]);
  }
  const pct = (part: number, whole: number): number => Math.round(Math.max(0, Math.min(100, (part / whole) * 100)) * 100) / 100;
  return [...lines.values()].map(([x1, x2, top, bottom]) => {
    const left = pct(x1 - 1, page.width), up = pct(top, page.height);
    return [left, up, pct(x2 + 1, page.width) - left, pct(bottom, page.height) - up];
  });
}
