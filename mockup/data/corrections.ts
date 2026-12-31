// T46: what the valuer sees of a returned report. The bank's own figures and data are left out here, so no screen receives them.
import { GAP, type Finding, type QuoteId, type Report, type Severity } from "./canvas.ts";
import { keyOf, type Decision } from "./decisions.ts";

export interface Correction {
  title: string; text: string;
  /** Where it is in the valuer's own report. */
  q?: QuoteId;
  /** Only on a finding shown in full. */
  sev?: Severity; rule?: string;
  lines: [label: string, value: string, q?: QuoteId][];
}

const VALUE: [string, string] = ["Explain the value", "The bank needs more support for the value in your report. Explain how you reached it."];
/** Findings that rest on the bank's figures: only what the valuer should explain. */
const EXPLAIN: Record<string, [title: string, text: string]> = {
  "BM-01": ["Explain the rate", "The bank needs more support for the rate per sqm. Explain how you chose it, with your evidence."],
  "BM-02": ["Check the comparables", "The bank could not confirm the source of every comparable. Check the references and correct any that are wrong."],
  "BM-03": ["Explain the choice of comparables", "Explain why you chose these comparables, and whether others were considered."],
  "BM-04": ["Explain the market since the comparables", "Explain how you allowed for changes in the market between the comparable sales and the valuation date."],
  "VR-01": VALUE, "VR-02": VALUE,
};

function correction(r: Report, f: Finding): Correction | undefined {
  if (/^(CK|RC)-/.test(f.rule)) {
    const lines: Correction["lines"] = [...(f.src ?? [])], gap = f.gap ?? GAP[r.id + f.rule];
    // The recalculated figure follows from the report's own numbers.
    if (gap && f.rule.startsWith("RC")) lines.push(gap[4].startsWith("Recalculated") ? [gap[4], gap[2]] : [gap[5], gap[3]]);
    return { title: f.title, text: f.text, q: f.q, sev: f.sev, rule: f.rule, lines };
  }
  const explain = EXPLAIN[f.rule];
  return explain && { title: explain[0], text: explain[1], q: f.q, lines: [] };
}

/** The accepted findings of a returned report, each thing to explain once. Governance findings are never included. */
export function correctionsOf(r: Report, d: Decision): Correction[] {
  if (d.status !== "returned") return [];
  const all = r.f.filter((f, i) => d.marks[keyOf(f, i)]?.how === "accepted").flatMap((f) => correction(r, f) ?? []);
  return all.filter((c, i) => c.rule || all.findIndex((o) => o.title === c.title) === i);
}
