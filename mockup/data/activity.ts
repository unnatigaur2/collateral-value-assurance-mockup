// What the user does in this browser tab: the uploads and the audit entries. Kept in sessionStorage.
import { AUD, FIRM, REPORTS, STAGES, count, type Report } from "./canvas.ts";
import type { Decisions } from "./decisions.ts";
import type { Extract } from "./extract.ts";
import type { Request } from "./requests.ts";
import { reportFrom, type Upload } from "./rules.ts";
import type { AddedValuer } from "./valuers.ts";

export type AuditCategory = "Change" | "Security" | "Access";
export interface Entry { at: number; who: string; category: AuditCategory; what: string; entity: string }
export interface Activity { startedAt: number | null; r1Ready: boolean; /** R1 is no longer listed on the Upload page. */ r1Cleared: boolean; entries: Entry[]; uploads: Upload[]; decisions: Decisions; /** T44: the revaluations the Head asked for. */ requests: Request[]; /** T47: the valuers the Head added. */ valuers: AddedValuer[] }
export const START: Activity = { startedAt: null, r1Ready: false, r1Cleared: false, entries: [], uploads: [], decisions: {}, requests: [], valuers: [] };

export const MAX_BYTES = 50 * 1024 * 1024; // FR-1-1
export const MAX_PAGES = 150;
export const STAGE_MS = 1300;
export const UPLOAD_MS = STAGES.length * STAGE_MS;

/** Adds an entry. The same entry twice within a second is one action, so it counts once. */
export function withEntry(a: Activity, e: Entry): Activity {
  const last = a.entries.findLast((x) => x.who === e.who && x.what === e.what && x.entity === e.entity), age = last ? e.at - last.at : Infinity;
  // In development React runs effects twice, so two views of one screen arrive as A, B, A, B. Changes are never dropped that way.
  const same = (last === a.entries.at(-1) && age < 1000) || (e.category === "Access" && age < 100);
  return same ? a : { ...a, entries: [...a.entries, e] };
}
export function startUpload(a: Activity, who: string, at: number): Activity {
  return a.startedAt ? a : withEntry({ ...a, startedAt: at }, { at, who, category: "Change", what: "Uploaded report", entity: "Report R1" });
}
export function finishUpload(a: Activity, at: number): Activity {
  return !a.startedAt || a.r1Ready ? a : withEntry({ ...a, r1Ready: true }, { at, who: "system", category: "Change", what: "Report ready", entity: "Report R1" });
}
/** When the user leaves the Upload page: a finished R1 is not listed there again. */
export const clearR1 = (a: Activity): Activity => (a.r1Ready && !a.r1Cleared ? { ...a, r1Cleared: true } : a);
export function restore(saved: string | null): Activity {
  try { return saved ? { ...START, ...(JSON.parse(saved) as Partial<Activity>) } : START; } catch { return START; }
}

/** The user's own files come after the samples: R10, R11 and so on. */
export const FIRST_OWN = 10;
/** R10 is the first version of report R10, R10-2 its second. Users see the number and the version, not this id. */
export const isOwnId = (id: string): boolean => /^R[1-9]\d+(-([2-9]|[1-9]\d+))?$/.test(id);
export const noOf = (id: string): string => id.split("-")[0] ?? id;
export const versionOf = (id: string): number => Number(id.split("-")[1] ?? 1);
/** The ids of all versions of a report, oldest first. */
export const versionsOf = (a: Activity, no: string): string[] => a.uploads.map((u) => u.id).filter((id) => noOf(id) === no);
export const nextId = (a: Activity): string => `R${FIRST_OWN + new Set(a.uploads.map((u) => noOf(u.id))).size}`;
export const nextVersion = (a: Activity, no: string): string => `${no}-${versionsOf(a, no).length + 1}`;
export const MAX_TITLE = 80;
/** No title when the user typed nothing. */
export const cleanTitle = (text: string): string | undefined => text.replace(/\s+/g, " ").trim().slice(0, MAX_TITLE).trim() || undefined;
/** A new version keeps the title of the report. */
export const titleFor = (a: Activity, no: string): string | undefined => a.uploads.findLast((u) => noOf(u.id) === no)?.title;
/** A new version must be for the plot of the current one. Without a plot number there, nothing can be compared. */
export const samePlot = (current: Extract, next: Extract): boolean => !current.facts.plot || current.facts.plot.toUpperCase() === next.facts.plot?.toUpperCase();
/** How the audit log names a report. */
export const versionName = (id: string): string => `Report ${noOf(id)}, version ${versionOf(id)}`;
export const entityOf = (a: Activity, id: string): string => (versionsOf(a, noOf(id)).length > 1 ? versionName(id) : `Report ${id}`);
export function addUpload(a: Activity, u: Upload, at: number): Activity {
  // A report sent for a revaluation request, and each later version of it, is for the loan of the request.
  const sentFor = u.assignment ?? a.uploads.find((x) => noOf(x.id) === noOf(u.id))?.assignment, loan = a.requests.find((q) => q.id === sentFor)?.loan;
  const next = { ...a, uploads: [...a.uploads, loan ? { ...u, loan } : u] };
  return withEntry(next, { at, who: "system", category: "Change", what: "Report ready", entity: entityOf(next, u.id) });
}

/** R1 and the user's own reports are in the inbox only after their upload, each in its latest version. */
export const shownReports = (a: Activity): Report[] => [...a.uploads.filter((u) => versionsOf(a, noOf(u.id)).at(-1) === u.id).map(reportFrom), ...REPORTS.filter((r) => r.id !== "R1" || a.r1Ready)];
/** A report by its id, also an earlier version. */
export function reportIn(a: Activity, id: string): Report | undefined {
  const own = a.uploads.find((u) => u.id === id);
  return own ? reportFrom(own) : shownReports(a).find((r) => r.id === id);
}
/** "Red per upload" counts the reports in the inbox, so it changes with each upload. */
export const shownFirms = (a: Activity): string[][] => {
  const reports = shownReports(a);
  return FIRM.map((f) => {
    const own = reports.filter((r) => r.v === f[0]);
    return f.with(7, own.length ? (own.reduce((sum, r) => sum + count(r, "red"), 0) / own.length).toFixed(1) : "—");
  });
};

const QATAR = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Qatar", year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
const DAY = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Qatar", year: "numeric", month: "2-digit", day: "2-digit" });
const part = (f: Intl.DateTimeFormat, at: number): ((type: string) => string) => { const parts = f.formatToParts(at); return (type) => parts.find((p) => p.type === type)?.value ?? ""; };

export interface AuditRow { no: number; day: string; time: string; who: string; category: string; what: string; entity: string }
export const SAMPLE_LAST = 4218;
/** This tab's entries above the sample ones, newest first. */
export function auditRows(a: Activity): AuditRow[] {
  const own = a.entries.map((e, i) => {
    const t = part(QATAR, e.at), d = part(DAY, e.at);
    return { no: SAMPLE_LAST + 1 + i, day: `${d("year")}-${d("month")}-${d("day")}`, time: `${t("day")} ${t("month")} ${t("year")}, ${t("hour")}:${t("minute")}:${t("second")}`, who: e.who, category: e.category, what: e.what, entity: e.entity };
  });
  const sample = AUD.map(([no = "", time, who = "", category = "", what = "", entity = ""]) => ({ no: Number(no.replace(",", "")), day: "2026-12-01", time: `1 Dec 2026, ${time}`, who, category, what, entity }));
  return [...own.reverse(), ...sample];
}
