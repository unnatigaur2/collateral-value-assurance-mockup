// T47: the Head adds a valuer, who can then sign in (docs/plan/mockup-screens.md). Run: npm test
import { deepStrictEqual as same, equal, ok } from "node:assert/strict";
import { test } from "node:test";
import { START, restore } from "../data/activity.ts";
import { assignmentsOf, wrongFile } from "../data/assignments.ts";
import type { Extract } from "../data/extract.ts";
import { requestRevaluation } from "../data/requests.ts";
import { FIRMS, addValuer, docProblem, isEmail, joinValuer, profileOf, usersOf, type NewValuer } from "../data/valuers.ts";

const licence = { kind: "licence", file: "Lawzan-valuation-licence.pdf", type: "pdf" } as const;
const nine: NewValuer = { firm: "V09", name: " Sample  Valuer ", email: "valuer@example.com", docs: [licence] };
const added = addValuer(START, nine, true, "head1", true, 1);

test("T47 the Head adds a valuer of a panel firm, who can then sign in", () => {
  same(usersOf(START), ["valuer06", "valuer03"]);
  same(usersOf(added), ["valuer06", "valuer03", "valuer09"]);
  same([profileOf(added, "valuer09")?.firm, profileOf(added, "valuer09")?.name], ["V09", "Sample Valuer"]);
  same(added.entries.map((e) => [e.who, e.what, e.entity]), [["head1", "Invited valuer", "Lawzan Valuers"]]);
  same(usersOf(restore(JSON.stringify(added))), usersOf(added));
});
test("T47 nothing is added without the Head, the licence, the register check, a name or an email", () => {
  equal(addValuer(START, nine, true, "auditor1", false, 1), START);
  equal(addValuer(START, nine, false, "head1", true, 1), START);
  equal(addValuer(START, { ...nine, docs: [{ ...licence, kind: "qualification" }] }, true, "head1", true, 1), START);
  equal(addValuer(START, { ...nine, name: "  " }, true, "head1", true, 1), START);
  equal(addValuer(START, { ...nine, email: "valuer" }, true, "head1", true, 1), START);
});
test("T47 an expired firm, an unknown firm and a firm with access cannot be added", () => {
  for (const firm of ["V11", "V99", "V06"]) equal(addValuer(START, { ...nine, firm }, true, "head1", true, 1), START, firm);
  equal(addValuer(added, nine, true, "head1", true, 2), added);
  same(FIRMS.filter((f) => f.expired).map((f) => f.code), ["V11"]);
  equal(FIRMS.length, 12);
});
test("T47 the new valuer has no assignment until the Head requests one, and only the firm's own", () => {
  same(assignmentsOf("valuer09", added.requests), []);
  const asked = requestRevaluation(added, "LN-1030", "V09", "2026-12-15", "head1", true, 9000), [own] = assignmentsOf("valuer09", asked.requests);
  equal(own?.plot, "PLOT-1030");
  same(assignmentsOf("valuer03", asked.requests).some((s) => s.id === own?.id), false);
  const x = (firm: string): Extract => ({ pages: [], scans: [], quotes: {}, facts: { firm, plot: "PLOT-1030" }, method: "other", comps: [] });
  same([wrongFile(own!, x("V09")) === "", wrongFile(own!, x("V06")) === ""], [true, false]);
});
test("T47 the status is Invited until the first sign-in", () => {
  equal(profileOf(added, "valuer09")?.joined, false);
  const joined = joinValuer(added, "valuer09");
  equal(profileOf(joined, "valuer09")?.joined, true);
  equal(joinValuer(joined, "valuer09"), joined);
  equal(joinValuer(START, "reviewer1"), START);
});
test("T47 documents: PDF, JPG or PNG by their content, up to 10 MB", () => {
  const bytes = (t: string): Uint8Array => new TextEncoder().encode(t), png = new Uint8Array([0x89, 0x50, 0x4e, 0x47]), jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);
  same([docProblem(9, bytes("%PDF-1.4")), docProblem(9, png), docProblem(9, jpg)], [{ type: "pdf" }, { type: "png" }, { type: "jpeg" }]);
  ok("text" in docProblem(9, bytes("<html>")));
  ok("text" in docProblem(11 * 1024 * 1024, bytes("%PDF-1.4")));
  same(["a@b.co", "a@b", "a b@c.de", ""].map(isEmail), [true, false, false, false]);
});
