// The report title and the clean Upload page (T29, T30, docs/plan/mockup-screens.md). Run: npm test
import { deepStrictEqual as same, equal, match, ok } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { before, test } from "node:test";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { MAX_TITLE, START, addUpload, cleanTitle, clearR1, finishUpload, nextVersion, reportIn, restore, startUpload, titleFor, type Activity } from "../data/activity.ts";
import { report, titleOf } from "../data/canvas.ts";
import { extract, type Extract } from "../data/extract.ts";
import { findingsPdf } from "../data/findings-pdf.ts";
import { readPages } from "../data/read.ts";
import { searchText } from "../data/search.ts";

const read = async (data: Uint8Array): Promise<string> => (await readPages(await getDocument({ data, verbosity: 0 }).promise)).map((p) => p.text).join(" ").replace(/\s+/g, " ");
let x: Extract, one: Activity;
before(async () => {
  x = extract(await readPages(await getDocument({ data: new Uint8Array(readFileSync(new URL("../report/pdf/Al-Wakra-land-valuation.pdf", import.meta.url))), verbosity: 0 }).promise));
  one = addUpload(addUpload(START, { id: "R10", file: "a.pdf", size: 1, x, title: "Coast road plot, December" }, 1), { id: "R11", file: "b.pdf", size: 1, x }, 9000);
});

test("T30 the R1 row is cleared only when R1 is ready, and R1 stays in the inbox", () => {
  const running = startUpload(START, "reviewer1", 1), ready = finishUpload(running, 9000);
  same([START, running].map((a) => clearR1(a).r1Cleared), [false, false]);
  equal(clearR1(ready).r1Cleared, true);
  ok(reportIn(clearR1(ready), "R1"));
  equal(clearR1(clearR1(ready)).r1Cleared, true);
  equal(restore(JSON.stringify(clearR1(ready))).r1Cleared, true);
});
test("T29 a typed title is used, an empty one gives the automatic title, samples keep their name", () => {
  same(["R10", "R11"].map((id) => titleOf(reportIn(one, id)!)), ["Coast road plot, December", "Vacant land, Al Wakra"]);
  equal(reportIn(one, "R10")?.prop, "Vacant land, Al Wakra");
  equal(titleOf(report("R2")!), "Apartment, Lusail");
});
test("T29 a title has no extra spaces and at most 80 characters", () => {
  equal(MAX_TITLE, 80);
  same(["  Coast   road ", "   ", "", "a".repeat(90)].map(cleanTitle), ["Coast road", undefined, undefined, "a".repeat(80)]);
});
test("T29 a new version keeps the title", () => {
  same(["R10", "R11"].map((no) => titleFor(one, no)), ["Coast road plot, December", undefined]);
  const two = addUpload(one, { id: nextVersion(one, "R10"), file: "c.pdf", size: 1, x, title: titleFor(one, "R10") }, 20_000);
  equal(titleOf(reportIn(two, "R10-2")!), "Coast road plot, December");
});
test("T29 the inbox search finds the title and the property", () => {
  const text = searchText(reportIn(one, "R10")!);
  match(text, /coast road plot/);
  match(text, /vacant land, al wakra/);
});
test("T29 the findings report has the title, with the property below it", async () => {
  match(await read(await findingsPdf(reportIn(one, "R10")!)), /R10 Coast road plot, December Vacant land, Al Wakra Valuer:/);
  match(await read(await findingsPdf(reportIn(one, "R11")!)), /R11 Vacant land, Al Wakra Valuer:/);
});
test("T29 the title survives a refresh", () => { equal(restore(JSON.stringify(one)).uploads[0]?.title, "Coast road plot, December"); });
