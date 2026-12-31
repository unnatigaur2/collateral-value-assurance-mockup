// The upload list and new versions of a report (T25 to T28, docs/plan/mockup-screens.md). Run: npm test
import { deepStrictEqual as same, equal, match, ok } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { before, test } from "node:test";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { NO_TEXT, going, retried, type Job } from "../components/intake.ts";
import { START, addUpload, entityOf, isOwnId, nextId, nextVersion, noOf, reportIn, restore, samePlot, shownFirms, shownReports, versionOf, versionsOf, type Activity } from "../data/activity.ts";
import { docOf, quoteOf } from "../data/docs.ts";
import { extract, type Extract } from "../data/extract.ts";
import { findingsPdf, findingsText } from "../data/findings-pdf.ts";
import { readPages, type PageText } from "../data/read.ts";
import type { Report } from "../data/canvas.ts";

const read = async (data: Uint8Array): Promise<PageText[]> => readPages(await getDocument({ data, verbosity: 0 }).promise);
const load = async (name: string): Promise<Extract> => extract(await read(new Uint8Array(readFileSync(new URL(`../report/pdf/${name}.pdf`, import.meta.url)))));
const rules = (r: Report | undefined): string[] => (r?.f ?? []).map((f) => f.rule).sort();
const put = (a: Activity, id: string, x: Extract, file = `${id}.pdf`): Activity => addUpload(a, { id, file, size: 1, x }, a.uploads.length * 5000 + 1);
let first: Extract, corrected: Extract, other: Extract, one: Activity, two: Activity;

before(async () => {
  [first, corrected, other] = await Promise.all([load("Al-Wakra-land-valuation"), load("Al-Wakra-land-valuation-corrected"), load("Al-Khor-villa-appraisal")]);
  one = put(put(START, "R10", first), "R11", other);
  two = put(one, nextVersion(one, "R10"), corrected, "corrected.pdf");
});

test("T25 leaving the Upload page clears finished and refused files and keeps the others", () => {
  const job = (key: number, state: Job["state"]): Job => ({ key, state, file: "a.pdf", stage: 0, notes: {}, text: "" });
  same(going([job(1, "waiting"), job(2, "running"), job(3, "ready"), job(4, "refused")]).map((j) => j.key), [1, 2]);
});
test("a valuer's next file takes the place of the refused ones for the same assignment or report only", () => {
  const job = (key: number, more: Partial<Job>): Job => ({ key, state: "refused", file: "a.pdf", stage: 0, notes: {}, text: "", firm: "V06", ...more });
  const left = (list: Job[], next: Partial<Job>): number[] => retried(list, job(9, { state: "waiting", ...next })).map((j) => j.key);
  const list = [job(1, { assignment: "AS-101" }), job(2, { assignment: "AS-101", of: "R10" }), job(3, { assignment: "AS-102" }), job(4, {}), job(5, { of: "R11" }), job(6, { firm: "V03" }), job(7, { state: "running" }), job(8, { firm: undefined })];
  same(left(list, { assignment: "AS-101", of: "R10" }), [3, 4, 5, 6, 7, 8]);
  same(left(list, {}), [1, 2, 3, 5, 6, 7, 8]);
  same(left(list, { of: "R11" }), [1, 2, 3, 4, 6, 7, 8]);
  same(left(list, { firm: undefined }), [1, 2, 3, 4, 5, 6, 7, 8]);
});
test("T26 a phrase over a line break is found, and both lines are highlighted", () => {
  equal(first.quotes["user"]?.text, "intended user of this report");
  equal(first.quotes["user"]?.boxes.length, 2);
  ok(!rules(reportIn(one, "R10")).includes("CK-01"));
});
test("T26 paragraphs, headings and table rows are not joined", async () => {
  const [page] = (await read(new Uint8Array(readFileSync(new URL("../report/pdf/Al-Wakra-land-valuation.pdf", import.meta.url))))).slice(1);
  match(page?.flow ?? "", /intended user of this report\.\nThe valuation/);
  match(page?.flow ?? "", /Basis of value\nThe property/);
  match(page?.flow ?? "", /Residential villas\nServices/);
  equal(page?.flow.length, page?.text.length);
});
test("T26 the message for a PDF without text names Print to PDF", () => { match(NO_TEXT, /no readable text.*Print to PDF.*original document/); });

test("T27 a new version keeps the report number, and the first version keeps its findings", () => {
  same(two.uploads.map((u) => [noOf(u.id), versionOf(u.id)]), [["R10", 1], ["R11", 1], ["R10", 2]]);
  const [v1, v2] = versionsOf(two, "R10").map((id) => reportIn(two, id));
  same(rules(v1), ["BM-01", "BM-02", "GV-03", "RC-01", "VR-01"]);
  same(rules(v2), ["BM-01", "BM-02", "GV-03", "VR-01"]);
  same([v1?.value, v2?.value], ["QAR 39,900,000.00", "QAR 39,000,000.00"]);
  same([v1, v2].map((r) => quoteOf(r?.id ?? "", "value")?.text.includes("39,000,000")), [false, true]);
  ok(docOf(v1!.id) !== docOf(v2!.id));
});
test("T27 the inbox and the scorecard use the latest version only", () => {
  const land = (a: Activity): (string | undefined)[] => shownReports(a).filter((r) => noOf(r.id) === "R10").map((r) => r.value);
  same([land(one), land(two)], [["QAR 39,900,000.00"], ["QAR 39,000,000.00"]]);
  equal(shownReports(two).length, shownReports(one).length);
  same([one, two].map((a) => shownFirms(a).find((f) => f[0] === "V06")?.[7]), ["1.0", "0.0"]);
});
test("T27 numbers: the next report and the next version", () => {
  same([nextId(two), nextVersion(two, "R10"), nextVersion(two, "R11")].map((id) => [noOf(id), versionOf(id)]), [["R12", 1], ["R10", 3], ["R11", 2]]);
  same(["R10-2", "R10-12", "R1-2", "R10-1", "R10-"].map(isOwnId), [true, true, false, false, false]);
});
test("T27 only the same plot is accepted, unless the current version states none", () => {
  const none = structuredClone(first); delete none.facts.plot;
  const lower = structuredClone(first); lower.facts.plot = "plot-0505";
  same([samePlot(first, corrected), samePlot(first, lower), samePlot(first, other), samePlot(first, none), samePlot(none, other)], [true, true, false, false, true]);
});
test("T27 the audit log names the version when there is more than one", () => {
  same([entityOf(one, "R10"), entityOf(two, "R10"), entityOf(two, "R10-2"), entityOf(two, "R11"), entityOf(two, "R4")], ["Report R10", "Report R10, version 1", "Report R10, version 2", "Report R11", "Report R4"]);
  same([two.entries.at(-1)?.what, two.entries.at(-1)?.entity], ["Report ready", "Report R10, version 2"]);
});
test("T27 the findings report names its version when there is more than one", async () => {
  const text = (r: Report, n: number): string => findingsText(r, n).map((b) => b.text).join("\n");
  match(text(reportIn(two, "R10")!, 2), /Version 1 of 2/);
  ok(!/Version|R10-/.test(text(reportIn(one, "R10")!, 1)));
  const pdf = (await read(await findingsPdf(reportIn(two, "R10-2")!, 2))).map((p) => p.text).join(" ");
  match(pdf, /Version 2 of 2/);
  ok(!pdf.includes("R10-2"));
});
test("T27 versions survive a refresh", () => { same(versionsOf(restore(JSON.stringify(two)), "R10"), versionsOf(two, "R10")); });
