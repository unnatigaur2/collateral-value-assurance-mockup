// T44: request a revaluation (docs/plan/mockup-screens.md). Run: npm test
import { deepStrictEqual as same, ok, strictEqual as equal } from "node:assert";
import { test } from "node:test";
import { START, addUpload, auditRows, reportIn, restore, type Activity } from "../data/activity.ts";
import { assignmentsOf, statusOf, wrongFile } from "../data/assignments.ts";
import type { Extract } from "../data/extract.ts";
import { LOANS, loanOf, loansNow, reasonsOf } from "../data/loans.ts";
import { CHOICES, dueText, openRequest, plotOf, progressOf, requestRevaluation } from "../data/requests.ts";

const DUE = "2026-12-15";
const ask = (a: Activity, loan = "LN-1030", firm = "V06", due = DUE, isHead = true): Activity => requestRevaluation(a, loan, firm, due, isHead ? "head1" : "auditor1", isHead, 1);
const x = (firm: string, plot: string): Extract => ({ pages: [], scans: [], quotes: {}, facts: { firm, plot }, method: "other", comps: [] });
const send = (a: Activity, id: string, plot: string, assignment?: string, firm = "V06"): Activity => addUpload(a, { id, file: "f.pdf", size: 1, x: x(firm, plot), assignment, firm }, 2);
const decide = (a: Activity, id: string, status: "approved" | "returned", loan: string): Activity => ({ ...a, decisions: { ...a.decisions, [id]: { status, marks: {}, reason: "", by: "reviewer1", at: 3, closedAt: 4, value: status === "approved" ? 5_000_000 : undefined, loan, firm: "V06", valued: "1 Dec 2026" } } });

test("T44 a request becomes an assignment of the chosen firm only, from AS-105", () => {
  const a = ask(START), q = a.requests[0]!;
  same([q.id, q.firm, q.plot, q.instructed, q.due, q.loan], ["AS-105", "V06", "PLOT-1030", "1 Dec 2026", "15 Dec 2026", "LN-1030"]);
  equal(assignmentsOf("valuer06", a.requests).at(-1), q);
  ok(!assignmentsOf("valuer03", a.requests).includes(q));
  equal(statusOf(a, q), "Assigned");
  equal(ask(a, "LN-1021", "V03").requests[1]?.id, "AS-106");
});
test("T44 only the Head can request, and an expired firm or a past date is refused", () => {
  equal(ask(START, "LN-1030", "V06", DUE, false), START);
  equal(ask(START, "LN-1030", "V11"), START);
  equal(ask(START, "LN-1030", "V99"), START);
  for (const due of ["", "2026-12-01", "2025-12-15", "soon"]) equal(ask(START, "LN-1030", "V06", due), START);
  equal(dueText("2027-09-05"), "5 Sep 2027");
  same(CHOICES.filter((c) => c.expired).map((c) => c.code), ["V11"]);
  equal(CHOICES.length, 12);
});
test("T44 only a property on the list can be requested, and not again while its request is open", () => {
  const fine = LOANS.find((l) => !reasonsOf(l).length)!;
  equal(ask(START, fine.ref), START);
  const a = ask(START);
  equal(ask(a, "LN-1030", "V02"), a);
});
test("T44 the row goes from Requested to Report received, Returned and back", () => {
  const a = ask(START), q = a.requests[0]!, sent = send(a, "R10", q.plot, q.id);
  equal(progressOf(a, q), "Requested");
  equal(progressOf(sent, q), "Report received");
  const back = decide(sent, "R10", "returned", q.loan);
  equal(progressOf(back, q), "Returned to the valuer");
  equal(openRequest(back, q.loan), q);
  equal(progressOf(send(back, "R10-2", q.plot, q.id), q), "Report received");
});
test("T44 an approved report closes the request, also when the bank added the approved version", () => {
  const a = ask(START), q = a.requests[0]!, sent = send(a, "R10", q.plot, q.id);
  equal(openRequest(decide(sent, "R10", "approved", q.loan), q.loan), undefined);
  equal(openRequest(decide(send(sent, "R10-2", q.plot, undefined, "V12"), "R10-2", "approved", q.loan), q.loan), undefined);
});
test("T44 every listed property has its own plot, and a PDF for another plot is refused", () => {
  equal(new Set(LOANS.map(plotOf)).size, LOANS.length);
  const q = ask(START, "LN-1010").requests[0]!;
  equal(wrongFile(q, x("V06", "PLOT-1010")), "");
  ok(wrongFile(q, x("V06", "PLOT-0505")).includes("PLOT-1010"));
});
test("T44 the report and its later versions belong to the loan of the request", () => {
  const a = ask(START, "LN-1010"), q = a.requests[0]!, sent = send(send(a, "R10", q.plot, q.id), "R10-2", q.plot);
  for (const id of ["R10", "R10-2"]) equal(loanOf(reportIn(sent, id)!)?.ref, "LN-1010");
  equal(loansNow(decide(sent, "R10-2", "approved", q.loan).decisions).find((l) => l.ref === "LN-1010")?.value, 5_000_000);
  equal(loanOf(reportIn(send(START, "R10", q.plot), "R10")!), undefined);
});
test("T44 the audit log names the loan, and requests survive a refresh but not a reset", () => {
  const a = ask(START), [row] = auditRows(a);
  same([row?.who, row?.category, row?.what, row?.entity], ["head1", "Change", "Requested revaluation", "Loan LN-1030"]);
  same(restore(JSON.stringify(a)).requests, a.requests);
  same(restore(null).requests, []);
  same(restore(JSON.stringify({ uploads: [] })).requests, []);
});
test("T44 a property whose new report waits for a decision is reviewed first", () => {
  equal(ask(START, "LN-1005"), START);
  equal(ask(decide(START, "R5", "returned", "LN-1005"), "LN-1005").requests.length, 1);
  const direct = send(START, "R10", "PLOT-0101");
  equal(ask(direct, "LN-1030").requests.length, 1);
});
