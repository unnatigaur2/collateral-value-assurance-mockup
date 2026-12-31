// Upload of R1 and the audit log of this tab. Run: npm test
import { deepStrictEqual as same, equal, ok } from "node:assert/strict";
import { test } from "node:test";
import { SAMPLE_LAST, START, auditRows, finishUpload, restore, shownFirms, shownReports, startUpload, withEntry, type Entry } from "../data/activity.ts";
import { AUD, count, report } from "../data/canvas.ts";

const T = Date.UTC(2026, 11, 23, 22, 30, 5); // 24 Dec 2026, 01:30:05 in Qatar
const entry = (at: number, what: string): Entry => ({ at, who: "reviewer1", category: "Access", what, entity: "Report R1" });
const uploaded = finishUpload(startUpload(START, "reviewer1", T), T + 12_000);

test("FR-1-1 R1 is in the inbox only when its upload has finished", () => {
  const ids = (a: typeof START): string => shownReports(a).map((r) => r.id).join();
  equal(ids(START), "R2,R3,R4,R5,R6,R7,R8,R9");
  equal(ids(startUpload(START, "reviewer1", T)), "R2,R3,R4,R5,R6,R7,R8,R9");
  equal(ids(uploaded), "R1,R2,R3,R4,R5,R6,R7,R8,R9");
});
test("S3 reports with red findings go from 6 to 7", () => {
  same([START, uploaded].map((a) => shownReports(a).filter((r) => count(r, "red") > 0).length), [6, 7]);
});
test("FR-1-1 a second click or a late timer does not upload R1 again", () => {
  equal(finishUpload(startUpload(uploaded, "head1", T + 20_000), T + 40_000), uploaded);
  equal(finishUpload(START, T), START);
});
test("FR-6-5 V05 has no red per upload before R1 is uploaded", () => {
  const v05 = (a: typeof START): string | undefined => shownFirms(a).find((f) => f[0] === "V05")?.[7];
  same([v05(START), v05(uploaded)], ["—", "2.0"]);
});
test("SEC-22 upload and ready are recorded as change entries, newest first from 4,219", () => {
  const rows = auditRows(uploaded);
  same(rows.slice(0, 3).map((r) => [r.no, r.who, r.category, r.what]), [[4220, "system", "Change", "Report ready"], [4219, "reviewer1", "Change", "Uploaded report"], [4218, "auditor1", "Access", "Viewed report"]]);
  equal(rows.length, AUD.length + 2);
});
test("§13.1 times are shown in Asia/Qatar, also across midnight", () => {
  const row = auditRows(uploaded).find((r) => r.no === SAMPLE_LAST + 1);
  same([row?.time, row?.day], ["24 Dec 2026, 01:30:05", "2026-12-24"]);
});
test("SEC-22 one action is recorded once, a later repeat again", () => {
  const once = withEntry(withEntry(START, entry(T, "Viewed report")), entry(T + 5, "Viewed report"));
  equal(once.entries.length, 1);
  equal(withEntry(once, entry(T + 5000, "Viewed report")).entries.length, 2);
  equal(withEntry(once, entry(T + 6, "Viewed page 16")).entries.length, 2);
});
test("SEC-22 two views recorded together and repeated at once are recorded once each", () => {
  const log = (category: Entry["category"], gap: number) => ["A", "B", "A", "B"].reduce((a, what, i) => withEntry(a, { at: T + (i > 1 ? gap : 0), who: "reviewer1", category, what, entity: "Report R3" }), START).entries.map((e) => e.what).join("");
  equal(log("Access", 5), "AB");
  equal(log("Access", 500), "ABAB");
  equal(log("Change", 5), "ABAB");
});
test("Activity survives a refresh; damaged storage starts fresh", () => {
  same(restore(JSON.stringify(uploaded)), uploaded);
  same(restore("{broken"), START);
  same(restore(null), START);
});
test("The sample entries do not mention R1 and fit the report they name", () => {
  ok(AUD.every((a) => a[5] !== "Report R1"));
  const upload = AUD.find((a) => a[4] === "Uploaded report");
  equal(upload?.[1]?.slice(0, 5), `09:${report("R4")?.t}`);
  same(AUD.map((a) => a[1]), AUD.map((a) => a[1]).sort().reverse());
});
