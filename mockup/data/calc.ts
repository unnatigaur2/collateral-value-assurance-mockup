// The figures the tabs work out from the report facts. Rules: CVA-SPEC.md §12, M3 to M5.
import { docOf, type Facts } from "./docs.ts";

export const TOLERANCE_PCT = 0.5; // recalc_tolerance_pct
export const money = (n: number): string => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const signed = (n: number, digits: number): string => {
  const text = Math.abs(n).toFixed(digits);
  return Number(text) === 0 ? `${text}%` : `${n < 0 ? "−" : "+"}${text}%`;
};
export const daysBetween = (a: string, b: string): number => Math.round((Date.parse(`${b} UTC`) - Date.parse(`${a} UTC`)) / 86_400_000);

export interface EqItem { op: string; label: string; value: string; unit: string; quote?: string }
export interface Equation { rule: string; title: string; items: EqItem[]; recalculated: number; diffPct: number; ok: boolean; tip: string; diff: string; share: number }

/** Recalculated value against the stated one. DCF is not recalculated, so it gives null. */
export const equation = (id: string): Equation | null => equationOf(docOf(id).facts);
export function equationOf(f: Facts): Equation | null {
  let rule: string, title: string, inputs: EqItem[], recalculated: number;
  if (f.kind === "comparison" && f.rate) {
    [rule, title] = ["RC-01", "RC-01 Adopted rate × area against stated value"];
    recalculated = f.area * f.rate;
    inputs = [
      { op: "", label: f.basis === "plot" ? "Plot area" : "Unit area", value: money(f.area), unit: `sqm, ${f.basis} basis`, quote: "area" },
      { op: "×", label: "Adopted rate", value: money(f.rate), unit: "QAR per sqm", quote: "rate" },
    ];
  } else if (f.kind === "income" && f.noi && f.yield_pct) {
    [rule, title] = ["RC-05", "RC-05 NOI ÷ yield against stated value"];
    recalculated = (f.noi * 100) / Number(f.yield_pct);
    inputs = [
      { op: "", label: "NOI in report", value: money(f.noi), unit: "QAR", quote: "noi" },
      { op: "÷", label: "Capitalisation yield", value: `${f.yield_pct}%`, unit: "per annum", quote: "yield" },
    ];
  } else return null;
  const gap = f.value - recalculated;
  const diffPct = (gap / recalculated) * 100;
  const ok = Math.abs(diffPct) <= TOLERANCE_PCT;
  return {
    rule, title, recalculated, diffPct, ok, tip: signed(diffPct, 2), share: Math.min(1, recalculated / f.value),
    diff: ok ? "The stated value is within the tolerance" : `QAR ${Math.abs(gap).toLocaleString("en-US")} ${gap > 0 ? "more" : "less"} than the recalculation`,
    items: [...inputs, { op: "=", label: "Recalculated", value: money(recalculated), unit: "QAR" }, { op: gap === 0 ? "=" : ok ? "≈" : "≠", label: "Stated value", value: money(f.value), unit: "QAR", quote: "value" }],
  };
}
