// The status of a report as steps, worked out from its review decision.
import type { Assignment, Status } from "./assignments.ts";
import type { Report } from "./canvas.ts";
import { keyOf, type Decision } from "./decisions.ts";
import { timeText } from "./proof.ts";
import { personName } from "./names.ts";

/** done: finished. now: where the report is. back: it went back a step. late: overdue. next: not reached. */
export interface Step { name: string; state: "done" | "now" | "back" | "late" | "next"; note: string }

export function milestonesOf(r: Report, d: Decision, replaced: boolean): Step[] {
  const list = r.f.map((f, i) => ({ f, key: keyOf(f, i) })).filter(({ f }) => f.sev !== "info");
  const decided = list.filter(({ key }) => d.marks[key]).length;
  const step = (name: string, state: Step["state"], note = ""): Step => ({ name, state, note });
  const submitted = step("Submitted", "done"), reviewed = step("Under review", "done"), approved = step("Approved", "next");
  if (d.status === "approved") return [submitted, reviewed, step("Waiting for approval", "done"), step("Approved", "done", `${personName(d.closedBy)}, ${timeText(d.closedAt ?? 0)}`)];
  if (d.status === "submitted") return [submitted, reviewed, step("Waiting for approval", "now", `Sent by ${personName(d.by)}, ${timeText(d.at)}`), approved];
  if (d.status === "returned") return [submitted, reviewed, step("Returned to the valuer", "back", `${personName(d.by)}, ${timeText(d.at)}`), approved];
  const waiting = step("Waiting for approval", "next");
  if (replaced) return [step("Submitted", "now", "Replaced by a newer version"), step("Under review", "next"), waiting, approved];
  if (d.note) return [submitted, step("Under review", "back", `Sent back by ${personName(d.closedBy)}`), waiting, approved];
  if (decided) return [submitted, step("Under review", "now", `${decided} of ${list.length} findings decided`), waiting, approved];
  return [step("Submitted", "now", "Waiting for review"), step("Under review", "next"), waiting, approved];
}

/** The same status as the valuer sees it: no names and nothing of the bank's own steps. Without an assignment it starts at Submitted. */
export function valuerSteps(status: Status, asked?: Assignment, overdue = false): Step[] {
  const at = { Assigned: 0, Submitted: 1, "Under review": 2, Returned: 2, Approved: 3 }[status];
  const state = (i: number): Step["state"] => (i < at || status === "Approved" ? "done" : i > at ? "next" : status === "Returned" ? "back" : overdue ? "late" : "now");
  const steps: Step[] = [
    { name: "Assigned", state: state(0), note: status === "Assigned" && asked ? (overdue ? `Overdue since ${asked.due}` : `Due ${asked.due}`) : "" },
    { name: "Submitted", state: state(1), note: status === "Submitted" ? "Waiting for the bank" : "" },
    { name: status === "Returned" ? "Returned by the bank" : "Under review", state: state(2), note: status === "Returned" ? "The bank asks for a correction" : "" },
    { name: "Approved", state: state(3), note: "" },
  ];
  return asked ? steps : steps.slice(1);
}
