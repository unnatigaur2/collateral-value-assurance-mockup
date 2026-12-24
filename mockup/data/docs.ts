// The synthetic reports R1 to R8: page titles, facts, comparables and quotes. Made by report/make_reports.py.
import raw from "./reports.json" with { type: "json" };

export interface Quote { page: number; text: string; before: string; after: string; boxes: [left: number, top: number, width: number, height: number][] }
export interface Comp { ref: string; date: string; area: number; rate: number; change: number; adjusted: number }
export interface Facts {
  kind: "comparison" | "income" | "dcf" | "other"; type: string; district: string; firm: string;
  instructed: string; inspected: string; valued: string; reported: string; plot: string;
  basis: "plot" | "unit"; area: number; value: number; words: string; rate?: number;
  rent?: number; vacancy?: number; occupancy?: number; costs?: number; noi?: number; yield_pct?: string;
  discount?: string; exit?: string; years?: number; bua?: string; restricted?: { value: number; days: number };
}
/** Page sizes in points, only for uploaded reports: they are drawn from the file, and the samples are A4 pictures. */
export interface ReportDoc { sizes?: [width: number, height: number][]; titles: string[]; size: number; facts: Facts; comps: Comp[]; quotes: Record<string, Quote> }

export const DOCS = raw as unknown as Record<string, ReportDoc>;

export function docOf(id: string): ReportDoc {
  const doc = DOCS[id];
  if (!doc) throw new Error(`No document for ${id}`);
  return doc;
}
export const quoteOf = (id: string, q: string | undefined): Quote | undefined => (q ? DOCS[id]?.quotes[q] : undefined);
