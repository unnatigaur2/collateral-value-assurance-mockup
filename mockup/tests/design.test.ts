// Figures on the Version 2 boards against what the site works out from the report facts. Run: npm test
import { deepStrictEqual as same, strictEqual as equal } from "node:assert";
import { test } from "node:test";
import { equation, money, signed } from "../data/calc.ts";
import { DATA, FLOW, GAP, HIST, REPORTS, count, fmt } from "../data/canvas.ts";
import { docOf, quoteOf } from "../data/docs.ts";
import { deviations, recentValuations } from "../data/firms.ts";
import { BENCH, EXPOSURE, changePct, deviation, historyOf, sameFirmRun, salesOf, subjectRate } from "../data/insight.ts";

test("V2Inbox: 9 reports, 7 with red findings (all but R7 and R9)", () => {
  equal(REPORTS.length, 9);
  equal(REPORTS.filter((r) => count(r, "red") > 0).length, 7);
});
test("V2Workspace: R1 quotes are on the pages of the board", () => {
  const pages = { value: 16, words: 18, rate: 15, area: 9, firm: 2, vdate: 1, district: 6, ptype: 6, plot: 7, tenure: 8 };
  for (const [q, page] of Object.entries(pages)) equal(quoteOf("R1", q)?.page, page, q);
  equal(docOf("R1").titles.length, 24);
});
test("V2Extracted: R1 quotes read as on the board", () => {
  for (const [, name, , q, page, text] of DATA) if (q) same([quoteOf("R1", q)?.page, quoteOf("R1", q)?.text], [page, text], name);
});
test("V2Recalc: R1 gives 7,200,000.00 and +6.25%, QAR 450,000 more", () => {
  const e = equation("R1");
  same([money(e?.recalculated ?? 0), e?.tip, e?.diff], ["7,200,000.00", "+6.25%", "QAR 450,000 more than the recalculation"]);
  same(docOf("R1").comps.map((c) => [c.rate, c.change, c.adjusted]), [[7900, 2, 8058], [8150, -3, 7905.5], [7780, 3, 8013.4]]);
});
test("V2RecalcIncome: R4 gives 12,500,000.00 and +7.20%, QAR 900,000 more", () => {
  const e = equation("R4");
  same([money(e?.recalculated ?? 0), e?.tip, e?.diff], ["12,500,000.00", "+7.20%", "QAR 900,000 more than the recalculation"]);
});
test("V2Workspace: the steps and bars in the findings match the recalculation", () => {
  for (const [key, id] of [["R1RC-01", "R1"], ["R4RC-05", "R4"]] as const) {
    equal(FLOW[key]?.at(-1)?.[2], money(equation(id)?.recalculated ?? 0));
    for (const [large, small, a, b] of [GAP[key]!]) same([money(large), money(small)], [a, b]);
  }
});
test("V2Benchmark: R3 is 22,183 per sqm, P92, 24.0% above the median of 148 sales", () => {
  const b = BENCH["R3"]!;
  same([fmt(Math.round(subjectRate("R3"))), b.at, signed(deviation("R3"), 1), b.n, salesOf(b).length, signed(b.index, 1)], ["22,183", 92, "+24.0%", 148, 148, "−12.0%"]);
  same(docOf("R3").comps.map((c, i) => [c.ref, c.date, c.area, c.rate, b.comps[i]]), [["TX-00101", "20 Nov 2025", 138, 21100, 86], ["TX-00102", "8 Dec 2025", 145, 21500, 89], ["TX-00103", "14 Dec 2025", 140, 22400, 93]]);
});
test("V2Variance: R6 +22.0% and +14.9%, R1 +8.5% and +9.6%", () => {
  const change = (id: string): string[] => { const h = historyOf(id), own = h.at(-1)!; return h.slice(0, -1).map((v) => signed(changePct(v.value, own.value), 1)); };
  same(change("R6"), ["+14.9%", "+22.0%"]);
  same(change("R1"), ["+9.6%", "+8.5%"]);
});
test("V2Governance: R1 chain of three, exposures 5.6 and 24.5 million", () => {
  same(sameFirmRun("R1").map((v) => [v.date, v.value]), HIST.map(([date, , value]) => [date, value]));
  same([EXPOSURE["R1"], EXPOSURE["R5"]], [5_600_000, 24_500_000]);
});
test("V2Firm: V03 shows the board's valuations; other firms have three plausible ones", () => {
  equal(recentValuations("V03")[0]?.[0], "PROP-0388");
  const ids = new Set<string>();
  for (let k = 1; k <= 12; k++) for (const v of recentValuations(`V${String(k).padStart(2, "0")}`)) { equal(v.length, 7); ids.add(v[0] ?? ""); }
  equal(ids.size, 36);
  equal(deviations("V03", 60).length, 60);
});
