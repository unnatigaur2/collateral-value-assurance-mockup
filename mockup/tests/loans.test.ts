// Features 3 and 4: the figures of the sample loans, and who can decide what. Run: npm test
import { deepStrictEqual as same, ok, strictEqual as equal } from "node:assert";
import { test } from "node:test";
import { START, auditRows, reportIn, restore, type Activity } from "../data/activity.ts";
import { FIRM, report } from "../data/canvas.ts";
import { approve, decisionOf, keyOf, mark, problem, sendBack, submit } from "../data/decisions.ts";
import { LOANS, excess, isNear, isOver, loansNow, ltv, pct, reasonsOf, stress, sum } from "../data/loans.ts";
import { EXPOSURE, historyOf } from "../data/insight.ts";

const share = (l: { owed: number; value: number }): string => pct(ltv(l.owed, l.value));
const r3 = report("R3")!, REASON = "The seller data supports this";
const decide = (a: Activity): Activity => r3.f.reduce((x, f, i) => mark(x, "R3", keyOf(f, i), "accepted", "", "reviewer1", i * 5000), a);

test("Loans: 40, eight of them those of R1 to R8 with the mockup's own figures", () => {
  equal(LOANS.length, 40);
  equal(new Set(LOANS.map((l) => l.ref)).size, 40);
  same(LOANS.slice(0, 8).map((l) => l.report), ["R1", "R2", "R3", "R4", "R5", "R6", "R7", "R8"]);
  for (const l of LOANS.slice(0, 8)) same([l.owed, l.value], [EXPOSURE[l.report!], historyOf(l.report!).find((v) => v.label === "Previous valuation")?.value]);
  for (const l of LOANS) { ok(FIRM.some((f) => f[0] === l.firm), l.firm); ok(l.owed < l.value); ok(Date.parse(`${l.valued} UTC`) < Date.UTC(2026, 11, 1), l.valued); }
});
test("Stress test: R2 goes from 69.2% to 81.4% and R3 from 72.0% to 84.6%, both over the limit", () => {
  const all = stress(LOANS), at = (id: string) => all.find((s) => s.loan.report === id)!;
  same([pct(at("R2").before), pct(at("R2").after), at("R2").newly], ["69.2%", "81.4%", true]);
  same([pct(at("R3").before), pct(at("R3").after), at("R3").newly], ["72.0%", "84.6%", true]);
  equal(all.filter((s) => s.hit).length, 12);
  ok(all.filter((s) => !s.hit).every((s) => s.before === s.after && !s.newly));
  equal(all.filter((s) => s.newly).length, 7);
  ok(all.filter((s) => s.newly).every((s) => s.hit && excess(s) > 0));
});
test("Portfolio: one loan over the limit, and the near ones are not counted as over", () => {
  const list = LOANS.map((l) => ltv(l.owed, l.value));
  same([list.filter(isOver).length, list.filter(isNear).length], [1, 4]);
  ok(!list.some((n) => isOver(n) && isNear(n)));
});
test("Revaluation: each reason follows from the loan", () => {
  const of = (id: string): string[] => reasonsOf(LOANS.find((l) => l.report === id)!).map((x) => x.reason);
  same([of("R1"), of("R5"), of("R6")], [["old", "limit"], ["old", "second"], ["old"]]);
  ok(LOANS.some((l) => reasonsOf(l).some((x) => x.reason === "panel")));
  ok(LOANS.some((l) => !reasonsOf(l).length));
});
test("Decision: no submission with an open red finding, or without a reason where one is needed", () => {
  equal(submit(START, r3, "accept", 0, "", "reviewer1", 1), START);
  ok(problem(r3, decisionOf(START, "R3"), "accept", 0, "").startsWith("2 high findings"));
  equal(mark(START, "R3", "BM-01:0", "overridden", "too short", "reviewer1", 1), START);
  const done = decide(START), d = decisionOf(done, "R3");
  equal(problem(r3, d, "accept", 0, ""), "");
  ok(problem(r3, d, "adjust", 0, REASON)); ok(problem(r3, d, "adjust", 2_900_000, "short")); ok(problem(r3, d, "return", 0, "")); ok(problem(r3, d, undefined, 0, ""));
});
test("Approval: only a Head, never on the own submission; the approved value then counts everywhere", () => {
  const sent = submit(decide(START), r3, "adjust", 2_900_000, REASON, "reviewer1", 50_000);
  equal(decisionOf(sent, "R3").status, "submitted");
  same(loansNow(sent.decisions), LOANS);
  equal(approve(sent, "R3", "reviewer1", false, 60_000), sent);
  equal(approve(sent, "R3", "reviewer1", true, 60_000), sent);
  const own = submit(decide(START), r3, "accept", 0, "", "head1", 50_000);
  equal(approve(own, "R3", "head1", true, 60_000), own);
  const done = approve(sent, "R3", "head1", true, 60_000), l = loansNow(done.decisions).find((x) => x.report === "R3")!;
  same([l.value, l.valued, share(l)], [2_900_000, "10 Nov 2026", "81.4%"]);
  same([decisionOf(done, "R3").before, decisionOf(done, "R3").value], [3_280_000, 2_900_000]);
  equal(sum(loansNow(done.decisions).map((x) => x.value)), sum(LOANS.map((x) => x.value)) - 380_000);
  equal(mark(done, "R3", "BM-01:0", null, "", "reviewer1", 70_000), done);
  same(auditRows(done).slice(0, 2).map((e) => [e.who, e.what, e.entity]), [["head1", "Approved review", "Report R3"], ["reviewer1", "Submitted review", "Report R3"]]);
  same(restore(JSON.stringify(done)).decisions, JSON.parse(JSON.stringify(done.decisions)));
});
test("Send back needs a reason and reopens the review; a returned report changes no value", () => {
  const sent = submit(decide(START), r3, "accept", 0, "", "reviewer1", 50_000);
  equal(sendBack(sent, "R3", "no", "head1", true, 60_000), sent);
  const back = decisionOf(sendBack(sent, "R3", REASON, "head1", true, 60_000), "R3");
  same([back.status, back.note, Object.keys(back.marks).length], ["open", REASON, r3.f.length]);
  const returned = submit(decide(START), r3, "return", 0, REASON, "reviewer1", 50_000);
  same([decisionOf(returned, "R3").status, loansNow(returned.decisions)], ["returned", LOANS]);
  equal(approve(returned, "R3", "head1", true, 60_000), returned);
  ok(reportIn(returned, "R3"));
});
