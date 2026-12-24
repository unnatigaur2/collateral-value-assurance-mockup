// Runs the Compliance check on the real CVA application in Docker on this laptop. Server side only.
// Every command is fixed here; the only outside value is a checked website name. Database tests are always rolled back.
import { execFile } from "node:child_process";
import { siteOf, type Inspection, type Outcome, type Result, type TestId } from "../data/proof.ts";

const PROJECT = "cva"; // the Compose project name in the main repository
const API = `${PROJECT}-api-1`, DB = `${PROJECT}-db-1`;
const REPO = "jogendra12345/collateral-value-assurance";

const sql = (user: string, secret: string, statement: string): string[] =>
  ["exec", DB, "bash", "-c", `PGPASSWORD=$(cat /run/secrets/${secret}) exec psql -h 127.0.0.1 -U ${user} -d cva -c "$0"`, `BEGIN; ${statement}; ROLLBACK;`];

export const COMMANDS: Record<Exclude<TestId, "checks">, { args: (site: string) => string[]; refusal: string }> = {
  history: { args: () => sql("postgres", "db_admin_password", "DELETE FROM audit_log"), refusal: "audit_log is append-only" },
  loans: { args: () => sql("cva_runtime", "db_runtime_password", "DROP TABLE loan"), refusal: "must be owner of table loan" },
  send: { args: (site) => ["exec", API, "python", "-c", "import sys, urllib.request as u; u.urlopen('https://' + sys.argv[1], timeout=15)", site], refusal: "403 Forbidden" },
  plant: { args: () => ["exec", API, "python", "-c", "open('/probe', 'w')"], refusal: "Read-only file system" },
  place: { args: () => ["exec", "-e", "APP_ENV=unknown-place", API, "python", "-m", "cva.interfaces.http"], refusal: "APP_ENV must be one of" },
};

export interface Run { code: number | null; output: string; missing: boolean }
export type Docker = (args: string[]) => Promise<Run>;
export const docker: Docker = (args) => new Promise((resolve) => {
  execFile("docker", args, { timeout: 40_000, windowsHide: true, maxBuffer: 1024 * 1024 }, (error, stdout, stderr) => {
    const code = error ? (typeof error.code === "number" ? error.code : null) : 0;
    resolve({ code, output: `${stdout}\n${stderr}`.trim(), missing: (error as NodeJS.ErrnoException | null)?.code === "ENOENT" });
  });
});

const OFFLINE = /no such container|connect to the docker api|is not running|cannot connect to the docker daemon|error during connect|docker desktop|dockerDesktopLinuxEngine/i;
/** Only the system's own refusal counts as blocked. */
export function judge(run: Run, refusal: string): { outcome: Outcome; answer: string } {
  const lines = run.output.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const said = lines.findLast((l) => l.includes(refusal));
  if (said && run.code !== 0) return { outcome: "blocked", answer: said.slice(0, 300) };
  if (run.missing || OFFLINE.test(run.output)) return { outcome: "offline", answer: "The real application did not answer." };
  return { outcome: run.code === 0 ? "not-blocked" : "unclear", answer: (lines.at(-1) ?? "No answer").slice(0, 300) };
}

export async function connected(run: Docker = docker): Promise<boolean> {
  const { code, output } = await run(["inspect", "-f", "{{.State.Running}}", API, DB]);
  return code === 0 && output.split(/\s+/).filter((w) => w === "true").length === 2;
}

const INSPECTIONS: [job: string, name: string][] = [
  ["secrets", "Code checked for passwords and keys"], ["sast", "Code checked for unsafe patterns"], ["dependency-scan", "Outside software checked for known weaknesses"],
  ["images", "Installed packages checked for known weaknesses"], ["backend", "System behaviour tested"], ["frontend", "Screens tested"],
];
/** GitHub's own results for the latest version on main. */
export function inspections(data: unknown): { outcome: Outcome; answer: string; list: Inspection[] } {
  const runs = (data as { check_runs?: { name: string; conclusion: string | null; head_sha: string }[] } | null)?.check_runs ?? [];
  const list = INSPECTIONS.flatMap(([job, name]) => { const run = runs.find((r) => r.name === job); return run ? [{ name, ok: run.conclusion === "success" }] : []; });
  const version = runs[0]?.head_sha.slice(0, 7) ?? "";
  if (list.length < INSPECTIONS.length) return { outcome: "unclear", answer: "Some inspection results are missing on GitHub.", list };
  const failed = list.filter((i) => !i.ok).length;
  return { outcome: failed ? "not-blocked" : "blocked", answer: `GitHub, version ${version}: ${list.length - failed} of ${list.length} inspections passed`, list };
}

export async function runTest(id: TestId, text: string, run: Docker = docker, get: typeof fetch = fetch): Promise<Result | null> {
  if (id === "checks") {
    try {
      const answer = await get(`https://api.github.com/repos/${REPO}/commits/main/check-runs?per_page=100`, { headers: { accept: "application/vnd.github+json" }, cache: "no-store", signal: AbortSignal.timeout(15_000) });
      if (!answer.ok) return { outcome: "offline", answer: "GitHub did not answer.", at: Date.now() };
      return { ...inspections(await answer.json()), at: Date.now() };
    } catch { return { outcome: "offline", answer: "GitHub could not be reached.", at: Date.now() }; }
  }
  const site = id === "send" ? siteOf(text) : "";
  if (id === "send" && !site) return null;
  const { args, refusal } = COMMANDS[id];
  return { ...judge(await run(args(site)), refusal), at: Date.now(), ...(site ? { site } : {}) };
}
