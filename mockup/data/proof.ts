// The Compliance check screen: six tests, each run live. Tests 1 to 5 run on the real CVA application on this
// laptop and test 6 reads the real check results from GitHub (lib/proof-run.ts). The screen shows only what came back.
// Rules: Qatar Central Bank, Technology Risks Regulation for banks (2018), paraphrased.
export type TestId = "history" | "loans" | "send" | "plant" | "place" | "checks";
export interface ProofTest { id: TestId; title: string; like: string; rule: string; asks: string; iso: string; blocked: string }
export const TESTS: ProofTest[] = [
  { id: "history", title: "Delete the activity history", like: "A bank ledger written in ink", rule: "8.4.4", asks: "Protect logs from being changed or deleted", iso: "8.15", blocked: "The history stayed. Not even the most powerful database user could delete it." },
  { id: "loans", title: "Destroy the loan records", like: "A cashier can use the till, not remove it", rule: "9.1.14.2", asks: "Give each user only the access they need", iso: "8.2", blocked: "The loan records stayed. The application is not allowed to remove them." },
  { id: "send", title: "Send data to an outside website", like: "One guarded exit with a guest list", rule: "9.1.6.2", asks: "Block internet traffic unless it is allowed", iso: "8.22", blocked: "Nothing left the system. The website is not on the approved list." },
  { id: "plant", title: "Plant a file inside the application", like: "A sealed cash machine", rule: "9.1.1.8", asks: "Keep a secure setup for every server", iso: "8.9", blocked: "The file was refused. The running application cannot be changed." },
  { id: "place", title: "Start the system in an unknown place", like: "A safe that opens only in its own branch", rule: "8.1.7", asks: "Keep test and live systems apart", iso: "8.31", blocked: "It refused to start in a place it does not know." },
  { id: "checks", title: "Inspect the latest version of the software", like: "A factory inspection line", rule: "9.7.1.4", asks: "Review code for weaknesses", iso: "8.28", blocked: "Every inspection passed." },
];

/** What came back. "blocked": the system refused, or every inspection passed. "unclear" and "offline" are never shown as a pass. */
export type Outcome = "blocked" | "not-blocked" | "unclear" | "offline";
export interface Inspection { name: string; ok: boolean }
export interface Result { outcome: Outcome; answer: string; at: number; site?: string; list?: Inspection[] }
export type Results = Partial<Record<TestId, Result>>;

// Compliance we plan to work towards. Nothing here is met yet, and no date is promised.
export const PIPELINE: { name: string; about: string }[] = [
  { name: "ISO/IEC 27001", about: "Information security certificate" },
  { name: "Qatar NIA", about: "National information security certificate" },
  { name: "ISO/IEC 42001", about: "Responsible management of AI" },
  { name: "QCB Technology Risks Regulation", about: "Technology and cyber security for banks" },
  { name: "QCB Data Handling and Protection Regulation", about: "How banks keep and share data" },
  { name: "QCB Artificial Intelligence Guideline", about: "Safe use of AI in banks" },
  { name: "Qatar personal data law (PDPPL)", about: "Privacy of people’s data" },
  { name: "RICS responsible use of AI", about: "AI in property valuation" },
];

const OUTCOMES: Outcome[] = ["blocked", "not-blocked", "unclear", "offline"];
export function restoreResults(saved: string | null): Results {
  try {
    const value: unknown = JSON.parse(saved ?? "{}");
    if (typeof value !== "object" || value === null) return {};
    return Object.fromEntries(Object.entries(value as Results).filter(([id, r]) => TESTS.some((t) => t.id === id) && !!r && OUTCOMES.includes(r.outcome) && typeof r.answer === "string" && typeof r.at === "number"));
  } catch { return {}; }
}
/** The host name in what the client says, or "" if it is not one. */
export function siteOf(text: string): string {
  const host = text.trim().toLowerCase().replace(/^[a-z]+:\/\//, "").split(/[/?#:]/)[0] ?? "";
  return host.length <= 253 && /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/.test(host) ? host : "";
}
export const timeText = (at: number): string => new Date(at).toLocaleString("en-GB", { timeZone: "Asia/Qatar", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
