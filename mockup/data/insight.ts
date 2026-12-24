// Data of the Benchmark, Variance and Governance tabs. All illustrative.
// R3's benchmark, the valuation history of R1 and R6, and the exposure of R1 and R5 come from the
// Version 2 canvas. The rest is added for the mockup, inside the limits of CVA-SPEC.md §12, so that
// only the findings of §11.5 appear.
import { docOf } from "./docs.ts";

export interface Benchmark {
  n: number;
  /** Peer rates at P0, P10, P25, median, P75, P90 and P100, QAR per sqm. */
  points: [number, number, number, number, number, number, number];
  at: number; // percentile of this report
  comps: number[]; // percentile of each comparable
  unverified?: string[]; // references that are in no bulletin
  index: number; // district index change since the comparables, %; NaN when not known
  lineage: string;
}
export const BENCH: Record<string, Benchmark> = {
  R1: { n: 64, points: [6500, 7050, 7520, 8050, 8610, 9180, 9900], at: 70, comps: [43, 54, 37], index: 0.8, lineage: "Run 48, weekly bulletins 46/2025 to 45/2026" },
  R2: { n: 112, points: [11600, 12900, 13800, 14700, 15950, 17100, 18600], at: 56, comps: [64, 74, 47], index: -9.6, lineage: "Run 48, weekly bulletins 45/2025 to 44/2026" },
  R3: { n: 148, points: [13000, 14765, 16168, 17890, 19795, 21682, 24000], at: 92, comps: [86, 89, 93], index: -12, lineage: "Run 48, weekly bulletins 46/2025 to 45/2026" },
  R5: { n: 36, points: [2700, 2960, 3180, 3420, 3660, 3930, 4200], at: 58, comps: [48, 71, 56], unverified: ["TX-00399"], index: 1.6, lineage: "Run 48, weekly bulletins 46/2025 to 45/2026" },
  R8: { n: 58, points: [7400, 8050, 8560, 9120, 9690, 10240, 11000], at: 45, comps: [40, 53, 33], index: -1.1, lineage: "Run 48, weekly bulletins 45/2025 to 44/2026" },
};
const LEVELS = [0, 10, 25, 50, 75, 90, 100];
export const medianOf = (b: Benchmark): number => b.points[3];
export const subjectRate = (id: string): number => { const f = docOf(id).facts; return f.value / f.area; };
export const deviation = (id: string): number => { const b = BENCH[id]; return b ? (subjectRate(id) / medianOf(b) - 1) * 100 : 0; };

export interface Sale { rate: number; p: number }
/** Example peer sales that follow the percentiles above. */
export function salesOf(b: Benchmark): Sale[] {
  return Array.from({ length: b.n }, (_, i) => {
    const p = ((i + 0.5) / b.n) * 100, k = LEVELS.findIndex((x) => x >= p);
    const [p0 = 0, p1 = 100] = [LEVELS[k - 1], LEVELS[k]], [r0 = 0, r1 = 0] = [b.points[k - 1], b.points[k]];
    return { p: Math.round(p), rate: Math.round(r0 + ((p - p0) / (p1 - p0)) * (r1 - r0)) };
  });
}

export interface Valuation { label: "Earlier valuation" | "Previous valuation" | "Second valuation" | "This report"; date: string; value: number; firm: string; method: string; rate: string }
const V = (label: Valuation["label"], date: string, value: number, firm: string, method: string, rate = "Not stated"): Valuation => ({ label, date, value, firm, method, rate });
const COMPARISON = "Market / comparison", CAPITALISATION = "Income / investment capitalisation", DCF = "Income / DCF";
const perSqm = (rate: string, basis: string): string => `QAR ${rate} per sqm, ${basis}`;

export const HISTORY: Record<string, Valuation[]> = {
  R1: [V("Earlier valuation", "20 Mar 2024", 6_980_000, "V05", COMPARISON, perSqm("7,756", "plot")), V("Previous valuation", "14 May 2025", 7_050_000, "V05", COMPARISON, perSqm("7,833", "plot")), V("This report", "10 Nov 2026", 7_650_000, "V05", COMPARISON, perSqm("8,000", "plot"))],
  R2: [V("Previous valuation", "10 Apr 2025", 1_950_000, "V12", COMPARISON, perSqm("16,250", "unit")), V("This report", "3 Nov 2026", 1_800_000, "V02", COMPARISON, perSqm("15,000", "unit"))],
  R3: [V("Previous valuation", "5 Aug 2025", 3_280_000, "V03", COMPARISON, perSqm("23,099", "unit")), V("This report", "10 Nov 2026", 3_150_000, "V03", COMPARISON, perSqm("22,183", "unit"))],
  R4: [V("Previous valuation", "12 Feb 2025", 12_600_000, "V02", CAPITALISATION), V("This report", "5 Nov 2026", 13_400_000, "V07", CAPITALISATION)],
  R5: [V("Previous valuation", "22 May 2025", 33_800_000, "V06", COMPARISON, perSqm("3,380", "plot")), V("This report", "12 Nov 2026", 35_000_000, "V11", COMPARISON, perSqm("3,500", "plot"))],
  R6: [V("Previous valuation", "18 Aug 2025", 43_500_000, "V10", DCF), V("Second valuation", "2 Sep 2026", 41_000_000, "V04", CAPITALISATION), V("This report", "12 Nov 2026", 50_000_000, "V08", DCF)],
  R7: [V("Previous valuation", "14 Jan 2025", 23_100_000, "V09", CAPITALISATION), V("This report", "9 Nov 2026", 24_000_000, "V01", CAPITALISATION)],
  R8: [V("Previous valuation", "3 Mar 2025", 1_010_000, "V04", COMPARISON, perSqm("9,182", "unit")), V("This report", "6 Nov 2026", 990_000, "V09", COMPARISON, perSqm("9,000", "unit"))],
};
export const historyOf = (id: string): Valuation[] => HISTORY[id] ?? [];
export const changePct = (from: number, to: number): number => (to / from - 1) * 100;

/** District index change from the previous valuation to this one, %. Only for types with a benchmark. */
export const INDEX_SINCE_PREVIOUS: Record<string, number> = { R1: 2.1, R2: -11, R3: -12.8, R5: 2.2, R8: -1.2 };

/** Outstanding loan amount, QAR. */
export const EXPOSURE: Record<string, number> = { R1: 5_600_000, R2: 1_350_000, R3: 2_360_000, R4: 10_050_000, R5: 24_500_000, R6: 24_000_000, R7: 16_800_000, R8: 740_000 };
// Placeholders, to be set by bank policy (FR-6-11, FR-6-13).
export const DUAL_THRESHOLD = 20_000_000;
export const MAX_SAME_FIRM = 3;

/** This report plus the unbroken run of earlier valuations by the same firm (FR-6-11). */
export function sameFirmRun(id: string): Valuation[] {
  const own = historyOf(id).filter((v) => v.label !== "Second valuation");
  const firm = own.at(-1)?.firm;
  const start = own.findLastIndex((v) => v.firm !== firm) + 1;
  return own.slice(start);
}
