// The status of a report as steps, worked out from its review decision.
import type { Report } from "./canvas.ts";
import { keyOf, type Decision } from "./decisions.ts";
import { timeText } from "./proof.ts";

/** done: finished. now: where the report is. back: it went back a step. next: not reached. */
export interface Step { name: string; state: "done" | "now" | "back" | "next"; note: string }

export function milestonesOf(r: Report, d: Decision, replaced: boolean): Step[] {
  const list = r.f.map((f, i) => ({ f, key: keyOf(f, i) })).filter(({ f }) => f.sev !== "info");
  const decided = list.filter(({ key }) => d.marks[key]).length;
  const step = (name: string, state: Step["state"], note = ""): Step => ({ name, state, note });
  const submitted = step("Submitted", "done"), reviewed = step("Under review", "done"), approved = step("Approved", "next");
  if (d.status === "approved") return [submitted, reviewed, step("Waiting for approval", "done"), step("Approved", "done", `${d.closedBy}, ${timeText(d.closedAt ?? 0)}`)];
  if (d.status === "submitted") return [submitted, reviewed, step("Waiting for approval", "now", `Sent by ${d.by}, ${timeText(d.at)}`), approved];
  if (d.status === "returned") return [submitted, reviewed, step("Returned to the valuer", "back", `${d.by}, ${timeText(d.at)}`), approved];
  const waiting = step("Waiting for approval", "next");
  if (replaced) return [step("Submitted", "now", "Replaced by a newer version"), step("Under review", "next"), waiting, approved];
  if (d.note) return [submitted, step("Under review", "back", `Sent back by ${d.closedBy}`), waiting, approved];
  if (decided) return [submitted, step("Under review", "now", `${decided} of ${list.length} findings decided`), waiting, approved];
  return [step("Submitted", "now", "Waiting for review"), step("Under review", "next"), waiting, approved];
}
