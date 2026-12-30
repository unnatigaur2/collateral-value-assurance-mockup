// Feature 4: the review decision and its approval. Kept in the browser tab with the other activity; every step goes to the audit log.
import { entityOf, withEntry, type Activity } from "./activity.ts";
import type { Finding, Report } from "./canvas.ts";
import { docOf } from "./docs.ts";
import { loanOf, loansNow } from "./loans.ts";

export const MIN_REASON = 15;
export type Outcome = "accept" | "adjust" | "return";
export const OUTCOMES: Record<Outcome, string> = { accept: "Accept the reported value", adjust: "Accept an adjusted value", return: "Return to the valuer" };
export interface Mark { how: "accepted" | "overridden"; reason: string; by: string }
export interface Decision {
  status: "open" | "submitted" | "approved" | "returned";
  marks: Record<string, Mark>;
  outcome?: Outcome; reason: string; by: string; at: number;
  /** The value decided on, the value it replaces and the loan it is for. */
  value?: number; before?: number; loan?: string; firm: string; valued: string;
  closedBy?: string; closedAt?: number;
  /** Why the Head sent it back. */
  note?: string;
}
export type Decisions = Record<string, Decision>;
export const NEW: Decision = { status: "open", marks: {}, reason: "", by: "", at: 0, firm: "", valued: "" };
export const decisionOf = (a: Activity, id: string): Decision => a.decisions[id] ?? NEW;

export const keyOf = (f: Finding, i: number): string => `${f.rule}:${i}`;
export const isReason = (text: string): boolean => text.trim().length >= MIN_REASON;
export const openRed = (r: Report, d: Decision): number => r.f.filter((f, i) => f.sev === "red" && !d.marks[keyOf(f, i)]).length;

/** Why the review cannot be submitted yet, or "" when it can. */
export function problem(r: Report, d: Decision, outcome: Outcome | undefined, value: number, reason: string): string {
  const red = openRed(r, d);
  if (red) return `${red} high finding${red > 1 ? "s" : ""} still need${red > 1 ? "" : "s"} a decision.`;
  if (!outcome) return "Choose what to do with the value.";
  if (outcome === "accept" && !docOf(r.id).facts.value) return "The report states no value that could be read, so it cannot be accepted as it is.";
  if (outcome === "adjust" && !(value > 0)) return "Enter the adjusted value.";
  if (outcome !== "accept" && !isReason(reason)) return `Give a reason of at least ${MIN_REASON} characters.`;
  return "";
}

const put = (a: Activity, id: string, d: Decision, who: string, at: number, what: string): Activity =>
  withEntry({ ...a, decisions: { ...a.decisions, [id]: d } }, { at, who, category: "Change", what, entity: entityOf(a, id) });

/** Accepts or overrides a finding; null takes the decision back. */
export function mark(a: Activity, id: string, key: string, how: Mark["how"] | null, reason: string, who: string, at: number): Activity {
  const d = decisionOf(a, id);
  if (d.status !== "open" || (how === "overridden" && !isReason(reason))) return a;
  const { [key]: _, ...others } = d.marks;
  const rule = key.split(":")[0] ?? key;
  return put(a, id, { ...d, marks: how ? { ...others, [key]: { how, reason: reason.trim(), by: who } } : others }, who, at, how === "accepted" ? `Accepted finding ${rule}` : how ? `Overrode finding ${rule}` : `Reopened finding ${rule}`);
}

export function submit(a: Activity, r: Report, outcome: Outcome, value: number, reason: string, who: string, at: number): Activity {
  const d = decisionOf(a, r.id);
  if (d.status !== "open" || problem(r, d, outcome, value, reason)) return a;
  const f = docOf(r.id).facts, loan = loanOf(r, loansNow(a.decisions));
  const decided = outcome === "accept" ? f.value : outcome === "adjust" ? value : undefined;
  const next: Decision = { ...d, status: outcome === "return" ? "returned" : "submitted", outcome, value: decided, reason: outcome === "accept" ? "" : reason.trim(), by: who, at, before: loan?.value, loan: loan?.ref, firm: r.v, valued: f.valued, note: undefined };
  return put(a, r.id, next, who, at, outcome === "return" ? "Returned report to valuer" : "Submitted review");
}

/** The Head approves or sends back. Nobody can do this to a review they submitted. */
export const canClose = (d: Decision, who: string, isHead: boolean): boolean => isHead && d.status === "submitted" && d.by !== who;
export function approve(a: Activity, id: string, who: string, isHead: boolean, at: number): Activity {
  const d = decisionOf(a, id);
  return canClose(d, who, isHead) ? put(a, id, { ...d, status: "approved", closedBy: who, closedAt: at }, who, at, "Approved review") : a;
}
export function sendBack(a: Activity, id: string, note: string, who: string, isHead: boolean, at: number): Activity {
  const d = decisionOf(a, id);
  return canClose(d, who, isHead) && isReason(note) ? put(a, id, { ...d, status: "open", note: note.trim(), closedBy: who, closedAt: at }, who, at, "Sent review back") : a;
}
