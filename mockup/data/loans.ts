// Features 3 and 4: one set of 40 sample loans feeds the Portfolio, Stress test, Revaluation list, Review decision and Credit memo.
// The loans of R1 to R8 use the values and exposures of insight.ts. The other 32 are illustrative.
import { daysBetween } from "./calc.ts";
import { REPORTS, type Report } from "./canvas.ts";
import type { Decisions } from "./decisions.ts";
import { docOf } from "./docs.ts";
import { isExpired } from "./firms.ts";
import { DUAL_THRESHOLD, EXPOSURE, HISTORY } from "./insight.ts";
import { firmName } from "./names.ts";

export const TODAY = "1 Dec 2026"; // the fixed day of the demo
export const LIMIT = 80;
export const LIMIT_NOTE = "Sample limit, to be set by the bank";
export const NEAR = 5; // points below the limit
export const SHOCK = -15;
export const SHOCK_NAME = "The Pearl and Lusail apartments −15%";

export interface Loan { ref: string; type: string; district: string; value: number; owed: number; firm: string; valued: string; second: boolean; report?: string }

// type, district, value in QAR, loan as % of value, valuer, valuation date, has a second valuation
const OTHERS: [string, string, number, number, string, string, boolean?][] = [
  ["Apartment", "The Pearl", 2_840_000, 74.8, "V03", "14 Oct 2026"], ["Apartment", "The Pearl", 3_620_000, 77.2, "V03", "18 Jun 2026"], ["Apartment", "The Pearl", 2_350_000, 58.2, "V06", "9 Mar 2026"], ["Apartment", "The Pearl", 4_100_000, 49.5, "V10", "27 Jan 2026"], ["Apartment", "The Pearl", 2_510_000, 71.5, "V03", "5 May 2026"],
  ["Apartment", "Lusail", 1_960_000, 69.1, "V03", "2 Oct 2026"], ["Apartment", "Lusail", 1_740_000, 63.4, "V12", "11 Aug 2026"], ["Apartment", "Lusail", 2_120_000, 70.3, "V02", "22 Apr 2026"], ["Apartment", "Lusail", 1_580_000, 66.0, "V04", "3 Feb 2026"], ["Apartment", "Lusail", 1_890_000, 61.0, "V09", "16 Jul 2026"],
  ["Villa", "Al Waab", 6_900_000, 62.3, "V05", "8 Sep 2026"], ["Villa", "Al Waab", 7_420_000, 55.4, "V01", "19 May 2026"], ["Villa", "Al Waab", 5_860_000, 76.4, "V08", "12 Feb 2026"], ["Villa", "Umm Salal", 3_950_000, 58.9, "V06", "25 Jun 2026"], ["Villa", "Umm Salal", 4_280_000, 66.8, "V11", "6 Apr 2026"],
  ["Apartment", "Al Gharrafa", 960_000, 64.6, "V09", "30 Sep 2026"], ["Apartment", "Al Gharrafa", 1_080_000, 52.8, "V04", "14 Mar 2026"], ["Apartment", "Al Sadd", 1_420_000, 70.4, "V07", "7 Aug 2026"], ["Apartment", "West Bay", 2_260_000, 59.7, "V12", "21 May 2026"],
  ["Vacant land", "Al Wakra", 4_280_000, 48.6, "V06", "17 Apr 2026"], ["Vacant land", "Al Wakra", 6_150_000, 53.7, "V10", "2 Jul 2026"], ["Vacant land", "Umm Salal", 5_300_000, 82.1, "V07", "24 Sep 2025"],
  ["Shop", "Al Sadd", 8_900_000, 61.8, "V02", "13 Jan 2026"], ["Shop", "Msheireb", 11_400_000, 57.0, "V08", "28 Aug 2026"], ["Shop", "Al Sadd", 7_250_000, 65.5, "V01", "10 Oct 2025"],
  ["Office building", "West Bay", 38_500_000, 60.3, "V03", "21 Sep 2026", true], ["Office building", "Lusail", 45_200_000, 47.6, "V08", "15 Jun 2026", true], ["Office building", "West Bay", 29_800_000, 54.4, "V05", "4 May 2026"],
  ["Residential building", "Al Rayyan", 19_600_000, 63.8, "V01", "26 Feb 2026"], ["Residential building", "Al Rayyan", 16_900_000, 58.0, "V12", "9 Sep 2026"], ["Residential building", "Al Sadd", 22_700_000, 67.0, "V04", "18 Nov 2025"], ["Residential building", "Msheireb", 27_300_000, 51.3, "V02", "1 Oct 2026"],
];

const ref = (i: number): string => `LN-${1001 + i}`;
export const LOANS: Loan[] = [
  ...REPORTS.filter((r) => !r.busy).map((r, i): Loan => {
    const history = HISTORY[r.id] ?? [], current = history.find((v) => v.label === "Previous valuation")!;
    const [type = "", district = ""] = r.prop.split(", ");
    return { ref: ref(i), type, district, value: current.value, owed: EXPOSURE[r.id] ?? 0, firm: current.firm, valued: current.date, second: history.some((v) => v.label === "Second valuation"), report: r.id };
  }),
  ...OTHERS.map(([type, district, value, share, firm, valued, second = false], i): Loan => ({ ref: ref(i + 8), type, district, value, owed: Math.round((value * share) / 1_000_000) * 10_000, firm, valued, second })),
];

/** The loan of a report. An uploaded report has one only if it was requested for a loan or its property matches. */
export const loanOf = (r: Report, loans: Loan[] = LOANS): Loan | undefined => loans.find((l) => (r.own?.loan ? l.ref === r.own.loan : l.report === (r.own ? r.own.match : r.id)));

/** The loans with the values the Head has approved in this tab. The latest approval of a property counts. */
export function loansNow(decisions: Decisions): Loan[] {
  const approved = Object.values(decisions).filter((d) => d.status === "approved" && d.value).sort((a, b) => (a.closedAt ?? 0) - (b.closedAt ?? 0));
  return LOANS.map((l) => {
    const d = approved.findLast((x) => x.loan === l.ref);
    return d ? { ...l, value: d.value ?? l.value, firm: d.firm, valued: d.valued } : l;
  });
}

export const ltv = (owed: number, value: number): number => (owed / value) * 100;
export const pct = (n: number): string => `${n.toFixed(1)}%`;
export const isOver = (n: number): boolean => n > LIMIT;
export const isNear = (n: number): boolean => !isOver(n) && n >= LIMIT - NEAR;
export const sum = (list: number[]): number => list.reduce((a, b) => a + b, 0);
export const millions = (n: number): string => `${(n / 1e6).toFixed(1)}m`;

export function isOld(valued: string): boolean {
  const d = new Date(`${TODAY} UTC`);
  d.setUTCMonth(d.getUTCMonth() - 12);
  return Date.parse(`${valued} UTC`) < d.getTime();
}
export const monthsOld = (valued: string): number => Math.floor(daysBetween(valued, TODAY) / 30.44);

export interface Stressed { loan: Loan; value: number; before: number; after: number; hit: boolean; newly: boolean }
/** The preset lowers the apartments in The Pearl and Lusail; every other value stays. */
export const stress = (loans: Loan[]): Stressed[] => loans.map((loan) => {
  const hit = loan.type === "Apartment" && (loan.district === "The Pearl" || loan.district === "Lusail");
  const value = hit ? loan.value * (1 + SHOCK / 100) : loan.value, before = ltv(loan.owed, loan.value), after = ltv(loan.owed, value);
  return { loan, value, before, after, hit, newly: isOver(after) && !isOver(before) };
});
/** The part of the loan above the limit. */
export const excess = (s: Stressed): number => Math.max(0, s.loan.owed - (LIMIT / 100) * s.value);

export type Reason = "old" | "limit" | "panel" | "second";
export const REASONS: Record<Reason, string> = { old: "Old valuation", limit: "Close to or over the limit", panel: "Valuer expired", second: "Second valuation missing" };
export function reasonsOf(l: Loan): { reason: Reason; text: string }[] {
  const n = ltv(l.owed, l.value), out: { reason: Reason; text: string }[] = [];
  if (isOld(l.valued)) out.push({ reason: "old", text: `Valued ${l.valued}, ${monthsOld(l.valued)} months ago` });
  if (isOver(n)) out.push({ reason: "limit", text: `Loan-to-value ${pct(n)} is over the ${LIMIT}% limit` });
  else if (isNear(n)) out.push({ reason: "limit", text: `Loan-to-value ${pct(n)} is within ${NEAR} points of the ${LIMIT}% limit` });
  if (isExpired(l.firm)) out.push({ reason: "panel", text: `${firmName(l.firm)}’s panel status has expired` });
  if (l.owed > DUAL_THRESHOLD && !l.second) out.push({ reason: "second", text: `Loan is above QAR ${DUAL_THRESHOLD / 1e6} million with no second valuation` });
  return out;
}
export const reportValue = (id: string): number => docOf(id).facts.value;
