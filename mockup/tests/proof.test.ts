// The Compliance check shows only what the real system answered. Run: npm test
import { deepStrictEqual as same, ok, strictEqual as equal } from "node:assert";
import { test } from "node:test";
import { PIPELINE, TESTS, restoreResults, siteOf, type TestId } from "../data/proof.ts";
import { COMMANDS, connected, inspections, judge, runTest, type Docker, type Run } from "../lib/proof-run.ts";

const run = (code: number | null, output: string, missing = false): Run => ({ code, output, missing });
const answering = (r: Run): Docker => () => Promise.resolve(r);

test("Compliance check: only the system's own refusal counts as blocked", () => {
  for (const { refusal } of Object.values(COMMANDS)) {
    equal(judge(run(1, `x\nERROR: ${refusal}\n`), refusal).outcome, "blocked");
    equal(judge(run(0, refusal), refusal).outcome, "not-blocked"); // the attempt succeeded
    equal(judge(run(0, ""), refusal).outcome, "not-blocked");
    equal(judge(run(1, "timed out"), refusal).outcome, "unclear");
    equal(judge(run(null, ""), refusal).outcome, "unclear"); // stopped after the time limit
    equal(judge(run(1, "Error response from daemon: No such container: cva-db-1"), refusal).outcome, "offline");
    equal(judge(run(1, "failed to connect to the docker API at npipe:////./pipe/dockerDesktopLinuxEngine"), refusal).outcome, "offline");
    equal(judge(run(null, "", true), refusal).outcome, "offline"); // Docker is not installed
  }
});
test("Compliance check: database attempts are always rolled back", () => {
  for (const id of ["history", "loans"] as const) ok(/^BEGIN; .+; ROLLBACK;$/.test(COMMANDS[id].args("").at(-1) ?? ""), id);
});
test("Compliance check: a website name is a plain host name, or nothing runs", async () => {
  same(["google.com", "https://www.Google.com/search?q=1", " bbc.co.uk "].map(siteOf), ["google.com", "www.google.com", "bbc.co.uk"]);
  for (const bad of ["", "localhost", "a b.com", "--help", "x;rm.com", "$(id).com", "-a.com", "1.1.1.1"]) equal(siteOf(bad), "", bad);
  let ran = false;
  equal(await runTest("send", "not a site", () => { ran = true; return Promise.resolve(run(0, "")); }), null);
  equal(ran, false);
});
test("Compliance check: every test but the inspection has a command, and connection needs both services", async () => {
  same(Object.keys(COMMANDS).sort(), TESTS.map((t) => t.id).filter((id) => id !== "checks").sort());
  for (const id of Object.keys(COMMANDS) as TestId[]) equal((await runTest(id, "example.com", answering(run(1, "?"))))?.outcome, "unclear");
  same(await Promise.all([run(0, "true\ntrue"), run(0, "true\nfalse"), run(1, "true\nError: No such object"), run(null, "", true)].map((r) => connected(answering(r)))), [true, false, false, false]);
});
test("Compliance check: inspections pass only when all six are there and green", async () => {
  const names = ["secrets", "sast", "dependency-scan", "images", "backend", "frontend"];
  const data = (conclusion: string | null, n = 6): unknown => ({ check_runs: names.slice(0, n).map((name, i) => ({ name, conclusion: i ? "success" : conclusion, head_sha: "497883cf001b" })) });
  same([inspections(data("success")), inspections(data("failure")), inspections(data(null)), inspections(data("success", 5)), inspections({}), inspections(null)].map((r) => r.outcome), ["blocked", "not-blocked", "not-blocked", "unclear", "unclear", "unclear"]);
  equal((await runTest("checks", "", answering(run(0, "")), () => Promise.reject(new Error("offline"))))?.outcome, "offline");
});
test("Compliance check: starts empty, drops unknown saved data, claims no compliance", () => {
  for (const bad of [null, "x", "null", "[1]", '{"history":{"outcome":"fine","answer":"","at":1}}', '{"other":{"outcome":"blocked","answer":"","at":1}}']) same(restoreResults(bad), {}, String(bad));
  ok(!/complian|certified/i.test(JSON.stringify(TESTS)));
});
test("Compliance check: the pipeline names each item once and promises no date", () => {
  equal(new Set(PIPELINE.map((c) => c.name)).size, PIPELINE.length);
  ok(!/20[2-9]\d|complian|certified/i.test(JSON.stringify(PIPELINE)));
});
