// T40: the valuer flow (docs/plan/mockup-screens.md). Run: npm test
import { deepStrictEqual as same, ok, strictEqual as equal } from "node:assert";
import { test } from "node:test";
import { START, addUpload, type Activity } from "../data/activity.ts";
import { ASSIGNMENTS, VALUERS, assignmentsOf, isOverdue, reasonOf, reportIdOf, statusOf, sentDirectly, statusOfReport, sentReport, wrongFile, wrongFirm } from "../data/assignments.ts";
import { report } from "../data/canvas.ts";
import { approve, keyOf, mark, sendBack, submit } from "../data/decisions.ts";
import { docOf } from "../data/docs.ts";
import type { Extract } from "../data/extract.ts";

const as = (id: string) => ASSIGNMENTS.find((a) => a.id === id)!;
const land = assignmentsOf("valuer06")[0]!, r3 = assignmentsOf("valuer03")[0]!, REASON = "The seller data supports this";
const x = (firm: string, plot: string): Extract => ({ pages: [], scans: [], quotes: {}, facts: { firm, plot }, method: "other", comps: [] });
const upload = (a: Activity, id: string): Activity => addUpload(a, { id, file: "f.pdf", size: 1, x: x("V06", land.plot), assignment: land.id }, 1);
const returned = (a: Activity, id: string): Activity => ({ ...a, decisions: { ...a.decisions, [id]: { status: "returned", marks: {}, reason: REASON, by: "reviewer1", at: 2, firm: "V06", valued: "" } } });

test("T40 each valuer has only the firm's own assignments, and nothing else is listed", () => {
  same(Object.entries(VALUERS), [["valuer06", "V06"], ["valuer03", "V03"]]);
  for (const [user, firm] of Object.entries(VALUERS)) { equal(assignmentsOf(user).length, 2); ok(assignmentsOf(user).every((a) => a.firm === firm)); }
  same(assignmentsOf("reviewer1"), []);
  equal(land.plot, "PLOT-0505");
  equal(r3.plot, docOf("R3").facts.plot);
  equal(new Set(ASSIGNMENTS.map((a) => a.id)).size, ASSIGNMENTS.length);
});
test("T40 status: Assigned, Submitted, Returned, and Submitted again for the new version", () => {
  equal(statusOf(START, land), "Assigned");
  const sent = upload(START, "R10");
  same([reportIdOf(sent, land), statusOf(sent, land)], ["R10", "Submitted"]);
  const back = returned(sent, "R10");
  equal(statusOf(back, land), "Returned");
  const again = upload(back, "R10-2");
  same([reportIdOf(again, land), statusOf(again, land)], ["R10-2", "Submitted"]);
});
test("T40 status: Under review from the first mark until the Head approves", () => {
  const report3 = report("R3")!;
  equal(statusOf(START, r3), "Submitted");
  const started = mark(START, "R3", keyOf(report3.f[0]!, 0), "accepted", "", "reviewer1", 1);
  equal(statusOf(started, r3), "Under review");
  const all = report3.f.reduce((a, f, i) => mark(a, "R3", keyOf(f, i), "accepted", "", "reviewer1", i * 5000), START);
  const sent = submit(all, report3, "accept", 0, "", "reviewer1", 50_000);
  equal(statusOf(sent, r3), "Under review");
  equal(statusOf(sendBack(sent, "R3", REASON, "head1", true, 60_000), r3), "Under review");
  equal(statusOf(approve(sent, "R3", "head1", true, 60_000), r3), "Approved");
});
test("T40 a PDF for another plot or from another firm is refused", () => {
  equal(wrongFile(land, x("V06", "plot-0505")), "");
  ok(wrongFile(land, x("V06", "PLOT-0912")).includes("PLOT-0505"));
  ok(wrongFile(land, x("V12", "PLOT-0505")).includes("Qimran Surveyors"));
  ok(wrongFile(land, x("V06", "")));
});
test("T40 overdue only without a report and past the due date", () => {
  equal(assignmentsOf("valuer03").filter((a) => isOverdue(START, a)).length, 1);
  ok(!isOverdue(START, r3) && !isOverdue(START, as(land.id)));
});
const direct = (a: Activity, id: string): Activity => addUpload(a, { id, file: "f.pdf", size: 1, x: x("V06", land.plot), firm: "V06" }, 1);

test("T41 a report sent without an assignment is listed for that firm only, and answers no assignment", () => {
  const sent = direct(START, "R10");
  same(sentDirectly(sent, "valuer06"), ["R10"]);
  same(sentDirectly(sent, "valuer03"), []);
  same(sentDirectly(sent, "reviewer1"), []);
  same([statusOf(sent, land), reportIdOf(sent, land)], ["Assigned", undefined]);
  // Neither an assignment's report nor the bank's own upload is listed there.
  same(sentDirectly(addUpload(START, { id: "R10", file: "f.pdf", size: 1, x: x("V06", land.plot), assignment: land.id, firm: "V06" }, 1), "valuer06"), []);
  same(sentDirectly(addUpload(START, { id: "R10", file: "f.pdf", size: 1, x: x("V06", land.plot) }, 1), "valuer06"), []);
});
test("T41 a returned report takes a new version, and only the latest version is listed", () => {
  const back = returned(direct(START, "R10"), "R10");
  equal(statusOfReport(back, "R10"), "Returned");
  const again = direct(back, "R10-2");
  same(sentDirectly(again, "valuer06"), ["R10-2"]);
  equal(statusOfReport(again, "R10-2"), "Submitted");
});
test("T41 the PDF must name the valuer's own firm", () => {
  equal(wrongFirm("V06", x("V06", "PLOT-9999")), "");
  ok(wrongFirm("V03", x("V06", land.plot)).includes("Marsoud Valuers"));
});
test("T41 a later version from the bank that names another firm is not shown to the valuer", () => {
  const sent = addUpload(direct(START, "R10"), { id: "R10-2", file: "bank.pdf", size: 1, x: x("V12", land.plot) }, 2);
  same(sentDirectly(sent, "valuer06"), ["R10"]);
});
test("T40 a later version from the bank that names another firm does not reach the assignment", () => {
  const sent = addUpload(upload(START, "R10"), { id: "R10-2", file: "bank.pdf", size: 1, x: x("V12", land.plot) }, 2);
  equal(reportIdOf(sent, land), "R10");
});
test("T42 details open only for the firm's own report sent without an assignment", () => {
  const sent = direct(direct(START, "R10"), "R10-2");
  equal(sentReport(sent, "valuer06", "R10"), "R10-2");
  equal(sentReport(sent, "valuer03", "R10"), undefined);
  equal(sentReport(sent, "valuer06", "R1"), undefined);
  equal(sentReport(upload(START, "R10"), "valuer06", "R10"), undefined);
});

test("the status in a sentence: the bank's reason when returned, the due date when assigned", () => {
  equal(reasonOf("Returned", "Correct the value", "7 Dec 2026"), "Correct the value");
  ok(reasonOf("Assigned", "", "7 Dec 2026").includes("due on 7 Dec 2026"));
  ok(reasonOf("Assigned", "", "24 Nov 2026", true).includes("was due on 24 Nov 2026"));
  for (const s of ["Submitted", "Under review", "Approved"] as const) ok(reasonOf(s, "Private").length > 10 && !reasonOf(s, "Private").includes("Private"));
});
