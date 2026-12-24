// The Standards screen claims only what is built. Run: npm test
import { ok, strictEqual as equal } from "node:assert";
import { test } from "node:test";
import { CONTROLS, NEXT } from "../data/standards.ts";

test("Standards: every control has a standard, a tried case and its evidence", () => {
  for (const c of CONTROLS) for (const v of [c.iso, c.nia, c.does, c.tried, c.result, c.evidence]) ok(v, c.name);
  equal(new Set(CONTROLS.map((c) => c.name)).size, CONTROLS.length);
});
test("Standards: partly built controls say what is left, and nothing claims compliance", () => {
  for (const c of CONTROLS) equal(c.status === "part", !!c.left, c.name);
  ok(!/complian|certified/i.test(JSON.stringify([CONTROLS, NEXT])));
});
