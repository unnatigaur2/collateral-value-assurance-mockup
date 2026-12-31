// T44: the Head asks a valuer firm to value a property of the Revaluation list again. Kept in the browser tab with the other activity.
import { noOf, shownReports, versionsOf, withEntry, type Activity } from "./activity.ts";
import { ASSIGNMENTS, statusOf, type Assignment } from "./assignments.ts";
import { FIRM } from "./canvas.ts";
import { docOf } from "./docs.ts";
import { isExpired } from "./firms.ts";
import { TODAY, loanOf, loansNow, reasonsOf, type Loan } from "./loans.ts";
import { firmName } from "./names.ts";

export interface Request extends Assignment { loan: string }

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** The day after the day of the demo, as a date field writes it. */
export const FIRST_DUE = new Date(Date.parse(`${TODAY} UTC`) + 86_400_000).toISOString().slice(0, 10);
const FIRST = Number(ASSIGNMENTS.at(-1)?.id.slice(3)) + 1;

/** The firms to choose from, by code. An expired firm is listed but cannot be picked. */
export const CHOICES: { code: string; expired: boolean }[] = FIRM.map(([code = ""]) => ({ code, expired: isExpired(code) })).sort((a, b) => firmName(a.code).localeCompare(firmName(b.code)));

/** The plot of a loan's property. Without a sample report it is made up (illustrative). */
export const plotOf = (l: Loan): string => (l.report && docOf(l.report).facts.plot) || `PLOT-${l.ref.slice(3)}`;

/** A date field's text (2026-12-15) as the demo writes dates (15 Dec 2026), or "" when it is not after the day of the demo. */
export function dueText(field: string): string {
  const [year, month, day] = field.split("-").map(Number), at = Date.parse(`${field}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(field) && at > Date.parse(`${TODAY} UTC`) ? `${day} ${MONTHS[(month ?? 1) - 1]} ${year}` : "";
}

/** The request for the loan that the Head has not closed by approving its report. */
export const openRequest = (a: Activity, loan: string): Request | undefined => a.requests.find((q) => {
  const sent = a.uploads.find((u) => u.assignment === q.id);
  return q.loan === loan && !(sent && versionsOf(a, noOf(sent.id)).some((id) => a.decisions[id]?.status === "approved"));
});

export type Progress = "Requested" | "Report received" | "Returned to the valuer";
export function progressOf(a: Activity, q: Request): Progress {
  const status = statusOf(a, q);
  return status === "Assigned" ? "Requested" : status === "Returned" ? "Returned to the valuer" : "Report received";
}

/** Whether a new report on the loan's property still waits for a decision. The bank reviews that one first. */
export const isWaiting = (a: Activity, loan: string): boolean => shownReports(a).some((r) => !r.busy && loanOf(r)?.ref === loan && !["approved", "returned"].includes(a.decisions[r.id]?.status ?? ""));

/** Only the Head can request, for a property that is due, has no open request and no report waiting for a decision. */
export function requestRevaluation(a: Activity, ref: string, firm: string, field: string, who: string, isHead: boolean, at: number): Activity {
  const loan = loansNow(a.decisions).find((l) => l.ref === ref), due = dueText(field);
  if (!isHead || !loan || !reasonsOf(loan).length || !due || openRequest(a, ref) || isWaiting(a, ref) || !CHOICES.some((c) => c.code === firm && !c.expired)) return a;
  const q: Request = { id: `AS-${FIRST + a.requests.length}`, firm, type: loan.type, district: loan.district, plot: plotOf(loan), instructed: TODAY, due, loan: ref };
  return withEntry({ ...a, requests: [...a.requests, q] }, { at, who, category: "Change", what: "Requested revaluation", entity: `Loan ${ref}` });
}
