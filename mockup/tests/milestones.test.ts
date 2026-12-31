import { deepStrictEqual as same, ok, strictEqual as equal } from "node:assert";
import { test } from "node:test";
import { START, type Activity } from "../data/activity.ts";
import { report } from "../data/canvas.ts";
import { approve, decisionOf, keyOf, mark, sendBack, submit } from "../data/decisions.ts";
import { ASSIGNMENTS } from "../data/assignments.ts";
import { milestonesOf, valuerSteps } from "../data/milestones.ts";

const r = report("R3")!, WHY = "The seller data supports this";
const steps = (a: Activity, old = false) => milestonesOf(r, decisionOf(a, "R3"), old);
const states = (a: Activity): string[] => steps(a).map((s) => s.state);
const first = mark(START, "R3", keyOf(r.f[0]!, 0), "accepted", "", "reviewer1", 1);
const all = r.f.reduce((a, f, i) => mark(a, "R3", keyOf(f, i), "accepted", "", "reviewer1", i), START);
const sent = submit(all, r, "accept", 0, "", "reviewer1", 50);

test("The status follows the review, step by step", () => {
  same(states(START), ["now", "next", "next", "next"]);
  same(states(first), ["done", "now", "next", "next"]);
  equal(steps(first)[1]?.note, "1 of 4 findings decided");
  same(states(sent), ["done", "done", "now", "next"]);
  same(states(approve(sent, "R3", "head1", true, 60)), ["done", "done", "done", "done"]);
});
test("Going back is shown as going back, never as done", () => {
  const back = steps(sendBack(sent, "R3", WHY, "head1", true, 60));
  same([back[1]?.state, back[1]?.note, back[2]?.state], ["back", "Sent back by Faris Jaberi", "next"]);
  const returned = steps(submit(all, r, "return", 0, WHY, "reviewer1", 50));
  same([returned[2]?.name, returned[2]?.state, returned[3]?.state], ["Returned to the valuer", "back", "next"]);
  ok(steps(START, true)[0]?.note.includes("newer version"));
});
test("The valuer sees the same status without the bank's own steps or names", () => {
  const asked = ASSIGNMENTS[0]!, look = (...a: Parameters<typeof valuerSteps>): string => valuerSteps(...a).map((s) => s.state).join(" ");
  equal(look("Assigned", asked), "now next next next");
  equal(look("Assigned", asked, true), "late next next next");
  equal(look("Submitted", asked), "done now next next");
  equal(look("Returned", asked), "done done back next");
  equal(look("Approved", asked), "done done done done");
  equal(look("Under review"), "done now next");
  for (const s of ["Assigned", "Submitted", "Under review", "Returned", "Approved"] as const) ok(!/reviewer|head|approval/i.test(JSON.stringify(valuerSteps(s, asked))));
});
