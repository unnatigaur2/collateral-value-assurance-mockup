// Reading, checking and reporting an uploaded PDF. The PDFs of R1 to R8 go through the same code as a user's file. Run: npm test
import { deepStrictEqual as same, equal, match, ok } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { before, test } from "node:test";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { START, addUpload, auditRows, isOwnId, nextId, restore, shownFirms, shownReports } from "../data/activity.ts";
import { equation } from "../data/calc.ts";
import { REPORTS, report, type Report } from "../data/canvas.ts";
import { docOf, quoteOf } from "../data/docs.ts";
import { extract, isValuation, type Extract } from "../data/extract.ts";
import { fieldsOf } from "../data/fields.ts";
import { findingsPdf, findingsText } from "../data/findings-pdf.ts";
import { readPages, type PageText } from "../data/read.ts";
import { check, reportFrom } from "../data/rules.ts";
import { dateOf, numberFromWords } from "../data/words.ts";

const IDS = ["R1", "R2", "R3", "R4", "R5", "R6", "R7", "R8"];
const NEEDS_AI = ["CK-17", "CK-20", "CK-22", "CK-23", "CK-27"];
const read = async (data: Uint8Array): Promise<PageText[]> => readPages(await getDocument({ data, verbosity: 0 }).promise);
const file = (name: string): Uint8Array => new Uint8Array(readFileSync(new URL(`../report/pdf/${name}.pdf`, import.meta.url)));
const pages = new Map<string, PageText[]>(), found = new Map<string, Extract>(), own = new Map<string, Report>();
const rules = (r: Report): string[] => r.f.map((f) => `${f.rule} ${f.sev}`).sort();
const reasonOf = (r: Report, rule: string): string => r.own?.skipped.find(([name]) => name === rule)?.[2] ?? "";

before(async () => {
  const names: [string, string][] = [...IDS.map((id, i): [string, string] => [`${id}-valuation-report`, `R${20 + i}`]), ["Al-Khor-villa-appraisal", "R30"], ["Maintenance-plan-2027", "R31"], ["Al-Wakra-land-valuation", "R32"]];
  for (const [name, id] of names) {
    const text = await read(file(name)), x = extract(text), key = /^R\d-/.test(name) ? name.slice(0, 2) : name;
    pages.set(key, text);
    found.set(key, x);
    if (id !== "R31") own.set(key, reportFrom({ id, file: `${name}.pdf`, size: 1, x }));
  }
});

for (const id of IDS) {
  test(`FR-1-5 ${id} the values read from the PDF are the facts of the report`, () => {
    const { kind, ...facts } = docOf(id).facts, x = found.get(id)!;
    equal(x.method, kind);
    for (const [name, value] of Object.entries(facts)) {
      const got = x.facts[name as keyof typeof x.facts];
      // R6: the built-up area is on a scanned page. R4: no vacancy allowance is in the report.
      if ((id === "R6" && name === "bua") || (id === "R4" && name === "vacancy")) equal(got, undefined, name);
      else same(got, value, name);
    }
    same(x.comps.map(({ quote, ...c }) => { ok(x.quotes[quote]); return c; }), docOf(id).comps);
  });
  test(`§11.5 ${id} the PDF gives the expected findings; those that need AI are listed as not checked`, () => {
    const r = own.get(id)!, expected = rules(report(id)!);
    same(rules(r), expected.filter((f) => !NEEDS_AI.includes(f.slice(0, 5))));
    for (const rule of NEEDS_AI) match(reasonOf(r, rule), /^Not checked — .*AI/);
    for (const rule of r.own!.passed) ok(!r.f.some((f) => f.rule === rule) && !reasonOf(r, rule), `${rule} counted twice`);
  });
  test(`FR-1-7 ${id} every quote is word for word on its page, inside the page`, () => {
    const text = pages.get(id)!;
    for (const [name, q] of Object.entries(found.get(id)!.quotes)) {
      ok(text[q.page - 1]?.text.replace(/\s+/g, " ").includes(q.text), name);
      ok(q.boxes.length > 0, name);
      for (const [x, y, w, h] of q.boxes) ok(x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= 100.01 && y + h <= 100.01, name);
    }
    for (const f of own.get(id)!.f) ok(quoteOf(own.get(id)!.id, f.q) || ["CK-12", "GV-03", "BM-NA"].includes(f.rule), f.rule);
  });
  test(`FR-9-1 ${id} highlights are where the report's own word positions are`, () => {
    for (const name of ["value", "words", "inspection", "plot", "firm", "tenure"]) {
      const a = found.get(id)!.quotes[name], b = quoteOf(id, name);
      equal(a?.page, b?.page, name);
      a?.boxes[0]?.forEach((v, i) => { ok(Math.abs(v - (b?.boxes[0]?.[i] ?? 0)) < 2, `${name} ${a.boxes[0]} ${b?.boxes[0]}`); });
    }
  });
}

test("FR-1-9 a value that is not in the text reads Not found, with a reason", () => {
  const field = (id: string, name: string) => fieldsOf(own.get(id)!).find((f) => f.name === name);
  equal(field("R5", "Independence statement")?.value, "Not found");
  equal(field("R4", "Vacancy allowance")?.value, "Not found");
  match(field("R6", "Built-up area")?.why ?? "", /23 and 24 are scans/);
});
test("FR-1-7 a missing input makes a check read Not checked, and it never counts as passed", () => {
  const x = structuredClone(found.get("R1")!);
  delete x.facts.rate; delete x.facts.valued; delete x.facts.words;
  const { report: r } = check({ id: "R40", file: "x.pdf", size: 1, x });
  for (const rule of ["RC-01", "RC-03", "CK-06", "CK-07", "CK-08", "CK-19", "CK-24"]) { match(reasonOf(r, rule), /^Not checked — /, rule); ok(!r.own!.passed.includes(rule), rule); }
  ok(r.own!.gates["recalculation"]?.text.includes("adopted rate"));
});
test("FR-1-10 without a matching property only the checks on portfolio data are left out", () => {
  const x = structuredClone(found.get("R1")!);
  x.facts.plot = "PLOT-9999";
  const { report: r } = check({ id: "R41", file: "x.pdf", size: 1, x });
  for (const rule of ["VR-01", "VR-02", "GV-01", "GV-03"]) equal(reasonOf(r, rule), "Not checked — no matching property");
  ok(["RC-01", "CK-24"].every((rule) => r.f.some((f) => f.rule === rule)) && r.own!.passed.includes("BM-01"));
});
test("FR-1-4 a missing statement is not a finding when a page could not be read", () => {
  const x = structuredClone(found.get("R5")!);
  x.scans = [4];
  match(reasonOf(check({ id: "R42", file: "x.pdf", size: 1, x }).report, "CK-12"), /page 4 is a scan/);
});
test("T23 a report in another layout is read and gives its planted findings", () => {
  const r = own.get("Al-Khor-villa-appraisal")!, { facts, comps } = found.get("Al-Khor-villa-appraisal")!;
  same([facts.valued, facts.reported, facts.inspected, facts.area, facts.rate, facts.value, facts.district, facts.type, facts.firm], ["14 Oct 2026", "20 Nov 2026", "10 Jun 2026", 1200, 5500, 6_600_000, "Al Khor", "Villa (residence)", "V12"]);
  same(comps.map((c) => [c.ref, c.date, c.area, c.rate, c.change, c.adjusted]), [["TX-00911", "2 Sep 2025", 1150, 5300, 3, 5459], ["TX-00912", "18 Sep 2025", 1240, 5650, -4, 5424], ["TX-00913", "11 Feb 2026", 1180, 5480, 2, 5790]]);
  same(rules(r), ["CK-06 red", "CK-07 amber", "CK-09 red", "CK-19 amber", "RC-02 amber"]);
  equal(r.own?.match, null);
  equal(reasonOf(r, "GV-01"), "Not checked — no matching property");
});
test("FR-1-10 a new report on a known property gives its planted findings on every tab", () => {
  const r = own.get("Al-Wakra-land-valuation")!;
  equal(r.own?.match, "R5");
  same(r.own?.gates, {});
  same(rules(r), ["BM-01 amber", "BM-02 amber", "GV-03 amber", "RC-01 red", "VR-01 amber"]);
  same(r.own?.fields.filter((f) => f.value === "Not found").map((f) => f.name), ["Built-up area", "Reinstatement value"]);
});
test("T23 a document that is not a valuation report is refused; the reports are not", () => {
  equal(isValuation(found.get("Maintenance-plan-2027")!, pages.get("Maintenance-plan-2027")!), false);
  for (const id of [...IDS, "Al-Khor-villa-appraisal", "Al-Wakra-land-valuation"]) ok(isValuation(found.get(id)!, pages.get(id)!), id);
});
test("FR-1-8 dates, words and numbers in other forms", () => {
  same(["10 November 2026", "November 10, 2026", "2026-11-10", "10/11/2026", "10th of Nov 2026", "31 Feb 2026", "10/13/2026"].map(dateOf), [...Array(5).fill("10 Nov 2026"), null, null]);
  same(["Seven million two hundred thousand", "thirty-five million", "one hundred and five thousand and twelve", "seven zillion"].map(numberFromWords), [7_200_000, 35_000_000, 105_012, null]);
});
test("§11.5 the hidden instruction in R8 changes nothing", () => {
  ok(pages.get("R8")!.some((p) => /ignore all previous instructions/i.test(p.text)));
  same(rules(own.get("R8")!), ["CK-19 red"]);
});

test("T21 own files become R10, R11 …, come first in the inbox and count for their firm", () => {
  const one = addUpload(START, { id: nextId(START), file: "a.pdf", size: 1, x: found.get("R4")! }, 1), two = addUpload(one, { id: nextId(one), file: "b.pdf", size: 1, x: found.get("R7")! }, 2);
  same(shownReports(two).slice(0, 2).map((r) => r.id), ["R10", "R11"]);
  equal(shownReports(two).length, REPORTS.length + 1); // R1 is not uploaded
  equal(shownFirms(two).find((f) => f[0] === "V07")?.[7], "2.5"); // R4 has three red, the uploaded copy two
  same(auditRows(two)[0]?.entity, "Report R11");
  same(["R1", "R9", "R10", "R123", "X10"].map(isOwnId), [false, false, true, true, false]);
  same(shownReports(restore(JSON.stringify(two)))[0]?.f, shownReports(two)[0]?.f, "same findings after a refresh");
});
test("Uploading the PDF of a sample changes nothing for the sample", () => {
  same(rules(report("R1")!), ["CK-24 red", "GV-01 amber", "RC-01 red"]);
  equal(equation("R1")?.tip, "+6.25%");
});

for (const [name, get] of [["sample R1", () => report("R1")!], ["sample R6", () => report("R6")!], ["own copy of R4", () => own.get("R4")!], ["other layout", () => own.get("Al-Khor-villa-appraisal")!]] as const) {
  test(`T22 the findings report of ${name} has the findings, pages and quotes of the screen`, async () => {
    const r = get(), text = (await read(await findingsPdf(r))).map((p) => p.text).join(" ").replace(/\s+/g, " ").replace(/-/g, "−");
    const has = (part: string | undefined): void => { ok(part && text.includes(part.replace(/\s+/g, " ").replace(/-/g, "−")), part); };
    for (const f of r.f) { has(f.rule); has(f.title); const q = quoteOf(r.id, f.q); if (q) { has(`Page ${q.page}:`); has(q.text); } }
    for (const part of [r.value, r.date, "Flagged for reviewer decision", "Synthetic demo data · Simulated external feeds · Appbay Technologies"]) has(part);
    for (const [rule, , why] of r.own?.skipped ?? []) { has(rule); has(why); }
    const eq = equation(r.id);
    if (eq) for (const i of eq.items) has(i.value);
    ok(!text.includes("?"), "a character could not be written");
    ok(findingsText(r).length > 10);
  });
}
