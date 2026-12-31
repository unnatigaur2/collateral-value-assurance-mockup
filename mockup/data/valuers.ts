// T47: the Head gives a valuer of a panel firm access. The firms come from the simulated panel register and are not changed here.
import { withEntry, type Activity } from "./activity.ts";
import { VALUERS } from "./assignments.ts";
import { FIRM } from "./canvas.ts";
import { isExpired } from "./firms.ts";
import { firmName, loginOf, personName, registrationOf } from "./names.ts";

export type DocKind = "licence" | "qualification" | "independence";
export const DOCS_ASKED: { kind: DocKind; name: string; needed: boolean }[] = [
  { kind: "licence", name: "Valuation licence", needed: true },
  { kind: "qualification", name: "Qualification certificate", needed: false },
  { kind: "independence", name: "Independence declaration", needed: false },
];
export type DocType = "pdf" | "png" | "jpeg";
export interface ValuerDoc { kind: DocKind; file: string; type: DocType }
export interface NewValuer { firm: string; name: string; email: string; docs: ValuerDoc[] }
export interface AddedValuer extends NewValuer { user: string; /** Has signed in at least once. */ joined: boolean }

/** The panel register's rows. Registration numbers and dates are made up (illustrative). */
export const FIRMS: { code: string; registration: string; until: string; expired: boolean }[] = FIRM.map(([code = ""]) => {
  const expired = isExpired(code);
  return { code, registration: registrationOf(code), until: expired ? "31 Oct 2026" : Number(code.slice(1)) % 2 ? "30 Jun 2027" : "31 Dec 2027", expired };
}).sort((a, b) => firmName(a.code).localeCompare(firmName(b.code)));

export const userOf = (firm: string): string => `valuer${firm.slice(1)}`;
/** Where the browser keeps a document. */
export const docId = (user: string, kind: DocKind): string => `doc-${user}-${kind}`;
export const isEmail = (text: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text.trim());
const clean = (text: string): string => text.replace(/\s+/g, " ").trim().slice(0, 80);

/** The valuers who can sign in: the two samples and those the Head added. */
export const usersOf = (a: Activity): string[] => [...Object.keys(VALUERS), ...a.valuers.map((v) => v.user)];
export function profileOf(a: Activity, user: string): AddedValuer | undefined {
  const firm = VALUERS[user];
  return firm ? { user, firm, name: personName(user), email: `${loginOf(user)}@${firmName(firm).split(" ")[0]?.toLowerCase()}.example`, docs: [], joined: true } : a.valuers.find((v) => v.user === user);
}
export const hasAccess = (a: Activity, firm: string): boolean => usersOf(a).some((user) => profileOf(a, user)?.firm === firm);

export const MAX_DOC = 10 * 1024 * 1024;
/** The type of a document by its first bytes, because its name can be wrong, or why it is refused. */
export function docProblem(size: number, start: Uint8Array): { type: DocType } | { text: string } {
  if (size > MAX_DOC) return { text: "The file is larger than 10 MB." };
  if (new TextDecoder("latin1").decode(start.subarray(0, 1024)).includes("%PDF-")) return { type: "pdf" };
  if (start[0] === 0x89 && start[1] === 0x50 && start[2] === 0x4e && start[3] === 0x47) return { type: "png" };
  if (start[0] === 0xff && start[1] === 0xd8 && start[2] === 0xff) return { type: "jpeg" };
  return { text: "Only PDF, JPG and PNG files are accepted." };
}

/** What is still missing, or "" when the invitation can be sent. */
export function missing(a: Activity, v: NewValuer, checked: boolean): string {
  const firm = FIRMS.find((f) => f.code === v.firm);
  if (!firm) return "Choose the firm.";
  if (firm.expired) return "The panel status of this firm has expired.";
  if (hasAccess(a, v.firm)) return "This firm already has a valuer with access.";
  if (!clean(v.name)) return "Enter the name of the valuer.";
  if (!isEmail(v.email)) return "Enter the email address of the valuer.";
  if (DOCS_ASKED.some((d) => d.needed && !v.docs.some((x) => x.kind === d.kind))) return "Add the valuation licence.";
  return checked ? "" : "Confirm that you compared the licence with the register.";
}
export function addValuer(a: Activity, v: NewValuer, checked: boolean, who: string, isHead: boolean, at: number): Activity {
  if (!isHead || missing(a, v, checked)) return a;
  const added: AddedValuer = { ...v, name: clean(v.name), email: v.email.trim(), user: userOf(v.firm), joined: false };
  return withEntry({ ...a, valuers: [...a.valuers, added] }, { at, who, category: "Change", what: "Invited valuer", entity: firmName(v.firm) });
}
export const joinValuer = (a: Activity, user: string): Activity =>
  a.valuers.some((v) => v.user === user && !v.joined) ? { ...a, valuers: a.valuers.map((v) => (v.user === user ? { ...v, joined: true } : v)) } : a;
