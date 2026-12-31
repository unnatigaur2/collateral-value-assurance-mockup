// T39: the loan and borrower panel (docs/plan/mockup-screens.md). Run: npm test
import { deepStrictEqual as same, ok, strictEqual as equal } from "node:assert";
import { test } from "node:test";
import { concentration, detailsOf, groupOf } from "../data/borrowers.ts";
import { LOANS } from "../data/loans.ts";

test("T39 every sample loan has a borrower reference, a category and a group, with no names", () => {
  const all = LOANS.map(detailsOf);
  equal(new Set(all.map((d) => d.borrower)).size, LOANS.length);
  for (const d of all) { ok(/^BR-\d{4}$/.test(d.borrower), d.borrower); ok(/^GRP-\d{4}$/.test(d.group), d.group); ok(d.category && d.purpose); }
});
test("T39 the original amount is not below the outstanding one, and the loan started before the demo day", () => {
  for (const l of LOANS) { const d = detailsOf(l); ok(d.original >= l.owed, l.ref); ok(Date.parse(`${d.start} UTC`) < Date.UTC(2026, 11, 1), d.start); }
});
test("T39 a group lists its other loans, not the loan itself", () => {
  const r1 = LOANS[0]!, others = groupOf(r1, LOANS);
  equal(detailsOf(r1).group, "GRP-0742");
  equal(others.length, 3);
  ok(others.every((l) => l.ref !== r1.ref && detailsOf(l).group === "GRP-0742"));
});
test("T39 FR-6-12 the two listed groups come from the sample loans, and no other shared group is above 80%", () => {
  same(concentration(LOANS).map(([id, text, share]) => [id, text, share]), [["GRP-0118", "6 properties, mainly Marsoud Valuers", 92], ["GRP-0742", "4 properties, mainly Ghadeen Valuation", 83]]);
});
