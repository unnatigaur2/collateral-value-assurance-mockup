// The findings report as a PDF (T22): the findings, pages and quotes that the screens show.
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage, type RGB } from "pdf-lib";
import { noOf, versionOf } from "./activity.ts";
import { equation } from "./calc.ts";
import { FEED, FOOT, SEV, count, firmName, titleOf, type Finding, type Report } from "./canvas.ts";
import { docOf, quoteOf } from "./docs.ts";

const W = 595.28, H = 841.89, LEFT = 52, WIDTH = W - 2 * LEFT, BOTTOM = 62;
const INK = rgb(0, 0.1, 0.25), GREY = rgb(0.34, 0.34, 0.34), LINE = rgb(0.82, 0.84, 0.88);
const COLOUR: Record<Finding["sev"], RGB> = { red: rgb(0.65, 0.11, 0.07), amber: rgb(0.62, 0.27, 0), info: rgb(0.12, 0.3, 0.55) };

export interface Block { text: string; size?: number; bold?: boolean; colour?: RGB; indent?: number; space?: number; rule?: boolean }

/** The content of the report, line by line. The version is named when there is more than one. */
export function findingsText(r: Report, versions = 1): Block[] {
  const out: Block[] = [];
  const add = (text: string, x: Omit<Block, "text"> = {}): void => { out.push({ text, ...x }); };
  const heading = (text: string): void => { add(text, { size: 14, bold: true, space: 18, rule: true }); };
  add("Findings report", { size: 24, bold: true });
  add(`${noOf(r.id)} ${titleOf(r)}`, { size: 14, bold: true, space: 6 });
  if (r.own?.title) add(r.prop);
  if (versions > 1) add(`Version ${versionOf(r.id)} of ${versions}${versionOf(r.id) < versions ? ", replaced by a newer version" : ""}`, { bold: true });
  add(`Valuer: ${firmName(r.v) || "not found"}`, { space: 10 });
  add(`Approach and method: ${r.m}`);
  add(`Valuation date: ${r.date}`);
  add(`Value stated in report: ${r.value}`);
  if (r.own && !r.own.match && !r.own.loan) add("No matching property found");
  const n = { red: count(r, "red"), amber: count(r, "amber"), info: count(r, "info") };
  add(`${n.red} high, ${n.amber} medium, ${n.info} info`, { bold: true, size: 12, space: 8 });
  add("Flagged for reviewer decision", { colour: GREY });

  heading("Findings");
  if (!r.f.length) add("None of the checks that ran raised a finding.");
  for (const f of r.f) {
    const quote = quoteOf(r.id, f.q), group = f.rule.slice(0, 2), feed = f.feed ?? FEED[group];
    add(`${SEV[f.sev][1]}  ${f.rule}  ${f.title}`, { bold: true, size: 11.5, colour: COLOUR[f.sev], space: 12 });
    add(f.text, { indent: 12 });
    if (quote) add(`Page ${quote.page}: “${quote.text}”`, { indent: 12 });
    for (const [label, value, q] of f.src ?? []) { const own = quoteOf(r.id, q); if (own && q !== f.q) add(`${label} ${value}. Page ${own.page}: “${own.text}”`, { indent: 12, colour: GREY }); }
    const note = group === "BM" && f.rule !== "BM-NA" ? "Reference range, not a valuation." : f.note;
    if (note) add(note, { indent: 12, colour: GREY });
    if (feed) add(`Simulated feed — ${feed} format`, { indent: 12, colour: GREY });
  }

  heading("Recalculation");
  const gate = r.own?.gates["recalculation"], eq = gate ? null : equation(r.id);
  if (gate) add(`${gate.title}. ${gate.text}`);
  else if (!eq) add("Discounted cash flow is not recalculated. Structural completeness checks only (CK-28…31); no recalculation.");
  else {
    add(eq.title, { bold: true });
    const op: Record<string, string> = { "≠": "against", "≈": "about" };
    for (const i of eq.items) { const q = quoteOf(r.id, i.quote); add(`${op[i.op] ?? i.op} ${i.label}: ${i.value} ${i.unit}${q ? `. Page ${q.page}: “${q.text}”` : ""}`.trim(), { indent: 12 }); }
    add(`Difference ${eq.tip}. ${eq.diff}. Tolerance 0.5%.`, { indent: 12 });
  }
  if (r.own) {
    heading("Not checked");
    for (const [rule, name, why] of r.own.skipped) add(`${rule} ${name}: ${why}.`, { space: 3 });
    heading("Checked, no finding");
    add(r.own.passed.length ? r.own.passed.toSorted().join(", ") : "None");
  }
  add(`Made from ${r.own ? `the uploaded file ${r.own.file}` : `the sample report ${r.id}`}, ${docOf(r.id).titles.length} pages. Prototype · sample data. Review checklist (starter set, to be validated by your team).`, { space: 18, colour: GREY, size: 9 });
  return out;
}

/** The standard PDF fonts know Western characters only. Others are written in a similar way, or as "?". */
export function printable(text: string, font: PDFFont): string {
  const known = new Set(font.getCharacterSet());
  return [...text.replace(/[−‐‑]/g, "-").replaceAll("≈", "about").replaceAll("≠", "not equal to").replace(/\s/g, " ")].map((c) => (known.has(c.codePointAt(0) ?? 0) ? c : "?")).join("");
}

function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (let word of text.split(" ")) {
    while (font.widthOfTextAtSize(word, size) > width) { // a word longer than the line
      let n = word.length - 1;
      while (n > 1 && font.widthOfTextAtSize(word.slice(0, n), size) > width) n--;
      if (line) { lines.push(line); line = ""; }
      lines.push(word.slice(0, n));
      word = word.slice(n);
    }
    const next = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(next, size) > width) { lines.push(line); line = word; } else line = next;
  }
  return [...lines, line];
}

export async function findingsPdf(r: Report, versions = 1): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Findings report ${noOf(r.id)} (synthetic demo data)`);
  const normal = await pdf.embedFont(StandardFonts.Helvetica), bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  let page: PDFPage = pdf.addPage([W, H]), y = H - 60;
  const blocks = findingsText(r, versions).map((b) => { const size = b.size ?? 10, font = b.bold ? bold : normal; return { ...b, size, font, lines: wrap(printable(b.text, font), font, size, WIDTH - (b.indent ?? 0)) }; });
  blocks.forEach((b, i) => {
    const height = (b.space ?? 2) + b.lines.length * b.size * 1.4, next = blocks[i + 1];
    // A heading stays with the first lines under it.
    const keep = b.bold && next ? next.lines.length * next.size * 1.4 + 14 : 0;
    if (y - height - keep < BOTTOM && y < H - 60) { page = pdf.addPage([W, H]); y = H - 60; }
    y -= b.space ?? 2;
    if (b.rule) page.drawLine({ start: { x: LEFT, y: y + 4 }, end: { x: W - LEFT, y: y + 4 }, thickness: 0.8, color: LINE });
    for (const line of b.lines) {
      y -= b.size * 1.4;
      if (y < BOTTOM) { page = pdf.addPage([W, H]); y = H - 60 - b.size * 1.4; }
      page.drawText(line, { x: LEFT + (b.indent ?? 0), y, size: b.size, font: b.font, color: b.colour ?? INK });
    }
  });
  const pages = pdf.getPages();
  pages.forEach((p, i) => {
    p.drawText(FOOT, { x: LEFT, y: 32, size: 8, font: normal, color: GREY });
    const text = `${noOf(r.id)}, page ${i + 1} of ${pages.length}`;
    p.drawText(text, { x: W - LEFT - normal.widthOfTextAtSize(text, 8), y: 32, size: 8, font: normal, color: GREY });
  });
  return pdf.save();
}
