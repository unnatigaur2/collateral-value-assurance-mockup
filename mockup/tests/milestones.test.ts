import { deepStrictEqual as same, ok, strictEqual as equal } from "node:assert";
import { test } from "node:test";
import { START, type Activity } from "../data/activity.ts";
import { report } from "../data/canvas.ts";
import { approve, decisionOf, keyOf, mark, sendBack, submit } from "../data/decisions.ts";
import { milestonesOf } from "../data/milestones.ts";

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
  same([back[1]?.state, back[1]?.note, back[2]?.state], ["back", "Sent back by head1", "next"]);
  const returned = steps(submit(all, r, "return", 0, WHY, "reviewer1", 50));
  same([returned[2]?.name, returned[2]?.state, returned[3]?.state], ["Returned to the valuer", "back", "next"]);
  ok(steps(START, true)[0]?.note.includes("newer version"));
});
