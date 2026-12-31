// T46: what a valuer sees of a returned report (docs/plan/mockup-screens.md). Run: npm test
import { deepStrictEqual as same, ok, strictEqual as equal } from "node:assert";
import { test } from "node:test";
import { REPORTS, report, type Report } from "../data/canvas.ts";
import { correctionsOf } from "../data/corrections.ts";
import { NEW, keyOf, type Decision, type Mark } from "../data/decisions.ts";

const by = "reviewer1", accepted: Mark = { how: "accepted", reason: "", by };
const returned = (r: Report, how = (_: number): Mark | undefined => accepted): Decision => ({ ...NEW, status: "returned", by, marks: Object.fromEntries(r.f.flatMap((f, i) => { const m = how(i); return m ? [[keyOf(f, i), m]] : []; })) });
const shown = (id: string) => correctionsOf(report(id)!, returned(report(id)!));

test("T46 only a returned report shows findings, and only those the reviewer accepted", () => {
  const r1 = report("R1")!;
  for (const status of ["open", "submitted", "approved"] as const) same(correctionsOf(r1, { ...returned(r1), status }), []);
  const some = correctionsOf(r1, returned(r1, (i) => (i === 0 ? accepted : i === 1 ? { how: "overridden", reason: "Private note of the bank", by } : undefined)));
  same(some.map((c) => c.title), ["Stated value differs from rate × area"]);
  ok(!JSON.stringify(some).includes("Private note"));
});
test("T46 checklist and recalculation findings are shown in full", () => {
  const [rate, words] = shown("R1");
  equal(rate?.sev, "red");
  ok(rate?.text.includes("0.5%"));
  same(rate?.lines, [["Stated value", "QAR 7,650,000", "value"], ["Adopted rate", "QAR 8,000 per sqm", "rate"], ["Plot area", "900.00 sqm", "area"], ["Recalculated, QAR", "7,200,000.00"]]);
  same(words?.lines.map(([, value]) => value), ["7,200,000", "7,650,000"]);
  equal(shown("R8")[0]?.q, "comps");
});
test("T46 governance findings are not shown", () => {
  equal(shown("R1").length, 2);
  same(shown("R5").map((c) => c.rule), ["CK-10", "CK-12", undefined]);
});
test("T46 benchmark and variance findings say what to explain, without the bank's figures", () => {
  for (const r of REPORTS) for (const f of r.f.filter((x) => /^(BM|VR)/.test(x.rule))) {
    const one: Report = { ...r, f: [f] };
    for (const c of correctionsOf(one, returned(one))) {
      same([c.sev, c.rule, c.lines], [undefined, undefined, []]);
      ok(!/\d|median|percentile|benchmark|second valuation|previous|index/i.test(`${c.title} ${c.text}`), `${r.id} ${f.rule}: ${c.text}`);
    }
  }
  equal(shown("R3").length, 4);
  equal(shown("R6").length, 1);
});
test("T46 a rule without agreed wording is left out, not shown", () => {
  const r: Report = { ...report("R3")!, f: [{ sev: "red", rule: "BM-99", title: "Secret 24%", text: "" }, { sev: "red", rule: "XX-01", title: "Secret", text: "" }] };
  same(correctionsOf(r, returned(r)), []);
});
