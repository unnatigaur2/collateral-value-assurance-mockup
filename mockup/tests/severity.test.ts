// The severities are called High and Medium on screen and in the findings report. Run: npm test
import { ok, deepStrictEqual as same } from "node:assert";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { SEV } from "../data/canvas.ts";

const root = new URL("../", import.meta.url);
const files = ["app", "components", "data"].flatMap((dir) => readdirSync(new URL(`${dir}/`, root), { recursive: true }).map((f) => `${dir}/${String(f).replaceAll("\\", "/")}`)).filter((f) => /\.tsx?$/.test(f));

test("Severities are named High, Medium and Info", () => { same(Object.values(SEV).map((s) => s[1]), ["High", "Medium", "Info"]); });
test("No text on screen calls a severity red or amber", () => {
  const words = /\b(Red|Amber)\b(?=[ "'`<])|\b(is|are|No|With|have|as|by) (red|amber)\b|\b(red|amber) (findings?|per|or)\b|\} (red|amber)\b/;
  for (const f of files) readFileSync(new URL(f, root), "utf8").split("\n").forEach((line, i) => { ok(!words.test(line.replace(/(^|\s)(\/\/|\/\*\*|\*).*$/, "")), `${f}:${i + 1} ${line.trim().slice(0, 120)}`); });
});
