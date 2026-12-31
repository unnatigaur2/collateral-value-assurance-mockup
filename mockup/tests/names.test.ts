// The names shown for the codes in the data, on screen and in the PDFs. Run: npm test
import { deepStrictEqual as same, equal, ok } from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { START } from "../data/activity.ts";
import { FIRM } from "../data/canvas.ts";
import { extract } from "../data/extract.ts";
import { FIRM_NAMES, accountFor, firmCode, firmName, loginOf, personName, registrationOf } from "../data/names.ts";
import { readPages } from "../data/read.ts";
import { addValuer } from "../data/valuers.ts";

const PDFS = new URL("../report/pdf/", import.meta.url);
const read = async (file: string) => readPages(await getDocument({ data: new Uint8Array(readFileSync(new URL(file, PDFS))), verbosity: 0 }).promise);

test("every panel firm has its own name, and the name leads back to the code", () => {
  same(Object.keys(FIRM_NAMES).sort(), FIRM.map(([code]) => code).sort());
  equal(new Set(Object.values(FIRM_NAMES)).size, 12);
  for (const code of Object.keys(FIRM_NAMES)) same([firmCode(firmName(code).toUpperCase()), firmCode(`Valuer ${code}`)], [code, code]);
  equal(firmCode("Another Firm"), "Another Firm");
  equal(new Set(Object.keys(FIRM_NAMES).map(registrationOf)).size, 12);
});
test("people sign in with their name or with the short name", () => {
  same(["reviewer1", "huda.rashwan", " Huda.Rashwan ", "head1", "nobody"].map((t) => accountFor(t)), ["reviewer1", "reviewer1", "reviewer1", "head1", "nobody"]);
  same([personName("head1"), loginOf("head1"), personName("system")], ["Faris Jaberi", "faris.jaberi", "System"]);
});
test("T47 an added valuer signs in with the typed name, unless it is taken or has no Latin letters", () => {
  const add = (name: string) => addValuer(START, { firm: "V09", name, email: "a@lawzan.example", docs: [{ kind: "licence", file: "a.pdf", type: "pdf" }] }, true, "head1", true, 1).valuers;
  same(["Rania Fakhoury", "Huda Rashwan", "رانيا"].map((n) => loginOf("valuer09", add(n))), ["rania.fakhoury", "valuer09", "valuer09"]);
  same(["rania.fakhoury", "valuer09"].map((t) => accountFor(t, add("Rania Fakhoury"))), ["valuer09", "valuer09"]);
  equal(accountFor("huda.rashwan", add("Huda Rashwan")), "reviewer1");
});
test("the sample PDFs name the firms and people, never a code, and still say that they are not real", async () => {
  for (const file of readdirSync(PDFS)) {
    const pages = await read(file), text = pages.map((p) => p.text).join(" ");
    ok(!/Valuer V\d|\bV\d\d\b|REG-|DEMO-|Sample Valuer/.test(text), file);
    ok(/synthetic|fictional/i.test(text), file);
    if (/^R\d|valuation(-\w+)?\.pdf$|appraisal/.test(file)) ok(FIRM_NAMES[extract(pages).facts.firm ?? ""], file);
  }
});
