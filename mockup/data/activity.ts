// What the user does in this browser tab: the upload of R1 and the audit entries. Kept in sessionStorage.
import { AUD, FIRM, REPORTS, STAGES, type Report } from "./canvas.ts";

export type AuditCategory = "Change" | "Security" | "Access";
export interface Entry { at: number; who: string; category: AuditCategory; what: string; entity: string }
export interface Activity { startedAt: number | null; r1Ready: boolean; entries: Entry[] }
export const START: Activity = { startedAt: null, r1Ready: false, entries: [] };

export const STAGE_MS = 1300;
export const UPLOAD_MS = STAGES.length * STAGE_MS;

/** Adds an entry. The same entry twice within a second is one action, so it counts once. */
export function withEntry(a: Activity, e: Entry): Activity {
  const last = a.entries.at(-1);
  const same = last && last.who === e.who && last.what === e.what && last.entity === e.entity && e.at - last.at < 1000;
  return same ? a : { ...a, entries: [...a.entries, e] };
}
export function startUpload(a: Activity, who: string, at: number): Activity {
  return a.startedAt ? a : withEntry({ ...a, startedAt: at }, { at, who, category: "Change", what: "Uploaded report", entity: "Report R1" });
}
export function finishUpload(a: Activity, at: number): Activity {
  return !a.startedAt || a.r1Ready ? a : withEntry({ ...a, r1Ready: true }, { at, who: "system", category: "Change", what: "Report ready", entity: "Report R1" });
}
export function restore(saved: string | null): Activity {
  try { return saved ? { ...START, ...(JSON.parse(saved) as Partial<Activity>) } : START; } catch { return START; }
}

/** R1 is in the inbox only after its upload. */
export const shownReports = (a: Activity): Report[] => REPORTS.filter((r) => r.id !== "R1" || a.r1Ready);
/** Valuer V05's only uploaded report is R1, so "red per upload" is empty until then. */
export const shownFirms = (a: Activity): string[][] => FIRM.map((f) => (f[0] === "V05" && !a.r1Ready ? f.with(7, "—") : f));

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
