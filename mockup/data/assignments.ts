// T40: what the bank asked a valuer firm to value. Sample data, illustrative. CVA-SPEC.md has no valuer sign-in.
import { noOf, type Activity } from "./activity.ts";
import { docOf } from "./docs.ts";
import type { Extract } from "./extract.ts";
import { TODAY } from "./loans.ts";
import { firmName } from "./names.ts";

export interface Assignment { id: string; firm: string; type: string; district: string; plot: string; instructed: string; due: string; /** A fixed sample report that already answers it. */ sample?: string }

/** The sample valuers who can sign in, with their firm. The Head can add others (T47). */
export const VALUERS: Record<string, string> = { valuer06: "V06", valuer03: "V03" };
/** The firm of a valuer: valuer09 is of V09. */
export const firmOfUser = (user: string): string | undefined => { const code = /^valuer(\d\d)$/.exec(user)?.[1]; return code && `V${code}`; };

export const ASSIGNMENTS: Assignment[] = [
  { id: "AS-101", firm: "V06", type: "Vacant land", district: "Al Wakra", plot: "PLOT-0505", instructed: "16 Nov 2026", due: "7 Dec 2026" },
  { id: "AS-102", firm: "V06", type: "Apartment", district: "The Pearl", plot: "PLOT-0731", instructed: "25 Nov 2026", due: "15 Dec 2026" },
  { id: "AS-103", firm: "V03", type: "Apartment", district: "The Pearl", plot: docOf("R3").facts.plot ?? "", instructed: "27 Oct 2026", due: "12 Nov 2026", sample: "R3" },
  { id: "AS-104", firm: "V03", type: "Apartment", district: "Lusail", plot: "PLOT-0644", instructed: "9 Nov 2026", due: "24 Nov 2026" },
];

/** The sample assignments and those the Head requested (T44). */
export const assignmentsOf = (user: string, requests: Assignment[] = []): Assignment[] => [...ASSIGNMENTS, ...requests].filter((a) => a.firm === firmOfUser(user));

/** The latest version of a report that names the firm: a version the bank added for another firm is not the valuer's to see. */
const latestOf = (a: Activity, no: string, firm: string | undefined): string | undefined => a.uploads.findLast((u) => noOf(u.id) === no && u.x.facts.firm === firm)?.id;

/** The latest version of the report sent for the assignment. */
export function reportIdOf(a: Activity, s: Assignment): string | undefined {
  const own = a.uploads.find((u) => u.assignment === s.id);
  return own ? latestOf(a, noOf(own.id), s.firm) : s.sample;
}

export type Status = "Assigned" | "Submitted" | "Under review" | "Returned" | "Approved";
export function statusOf(a: Activity, s: Assignment): Status {
  const id = reportIdOf(a, s);
  return id ? statusOfReport(a, id) : "Assigned";
}
export function statusOfReport(a: Activity, id: string): Exclude<Status, "Assigned"> {
  const d = a.decisions[id];
  if (d?.status === "returned") return "Returned";
  if (d?.status === "approved") return "Approved";
  return d && (d.status === "submitted" || d.note || Object.keys(d.marks).length) ? "Under review" : "Submitted";
}

/** The status in a sentence, for the valuer. When the bank returned the report it is the bank's reason. */
export function reasonOf(status: Status, returned: string, due = "", overdue = false): string {
  if (status === "Returned") return returned;
  if (status === "Assigned") return overdue ? `The report was due on ${due} and has not been sent.` : `The bank is waiting for your report. It is due on ${due}.`;
  return { Submitted: "The bank has your report. Its review has not started.", "Under review": "The bank is reviewing your report.", Approved: "The bank approved your report. Nothing more is needed." }[status];
}

export const isOverdue = (a: Activity, s: Assignment): boolean => !reportIdOf(a, s) && Date.parse(`${s.due} UTC`) < Date.parse(`${TODAY} UTC`);

/** T41: for each report the valuer's firm sent without an assignment, the latest version that names the firm, newest first. */
export function sentDirectly(a: Activity, user: string): string[] {
  const nos = new Set(a.uploads.filter((u) => u.firm && u.firm === firmOfUser(user) && !u.assignment).map((u) => noOf(u.id)));
  return [...nos].reverse().map((no) => latestOf(a, no, firmOfUser(user)) ?? no);
}

/** T42: the version of report `no` whose details the valuer may open, if any. */
export const sentReport = (a: Activity, user: string, no: string): string | undefined => sentDirectly(a, user).find((id) => noOf(id) === no);

export const wrongFirm = (firm: string, x: Extract): string => (x.facts.firm === firm ? "" : `This PDF does not name your firm, ${firmName(firm)}, as the valuer.`);

/** Why the file cannot answer the assignment, or "" when it can. */
export function wrongFile(s: Assignment, x: Extract): string {
  if (x.facts.plot?.toUpperCase() !== s.plot) return `This PDF does not state the plot of the assignment, ${s.plot}.`;
  return wrongFirm(s.firm, x);
}
