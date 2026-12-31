// The names on screen for the codes in the data. All firms and people are fictional. The firm names were searched on the web on
// 31 Dec 2026 and matched no real company (CVA-SPEC.md §11.3). report/facts.py has the same names for the PDFs.
import type { AddedValuer } from "./valuers.ts";

export const FIRM_NAMES: Record<string, string> = {
  V01: "Rimthan Valuation", V02: "Tilwan Surveyors", V03: "Marsoud Valuers", V04: "Nakhwan Appraisal", V05: "Ghadeen Valuation", V06: "Qimran Surveyors",
  V07: "Sahlaan Appraisal", V08: "Mizwar Valuation", V09: "Lawzan Valuers", V10: "Zafiran Surveyors", V11: "Sufrani Appraisal", V12: "Dirwaz Valuation",
};
/** The name of a firm by its code. A firm that is not on the panel keeps the name read from its report. */
export const firmName = (code: string): string => FIRM_NAMES[code] ?? code;
/** The code of a firm by its name or by "Valuer V03", or the text itself for a firm that is not on the panel. */
export function firmCode(text: string): string {
  const name = text.replace(/\s+/g, " ").trim();
  return Object.keys(FIRM_NAMES).find((code) => [firmName(code), `Valuer ${code}`].some((n) => n.toLowerCase() === name.toLowerCase())) ?? name;
}
export const registrationOf = (code: string): string => `RV-${1040 + Number(code.slice(1)) * 17}`;

const PEOPLE: Record<string, string> = { reviewer1: "Huda Rashwan", head1: "Faris Jaberi", auditor1: "Mona Khoury", valuer06: "Omar Shahin", valuer03: "Lina Barakat", system: "System" };
/** The name of a person by the account. The Head types the name of a valuer that is added (T47). */
export const personName = (user = "", added: AddedValuer[] = []): string => PEOPLE[user] ?? added.find((v) => v.user === user)?.name ?? user;
const slug = (name: string): string => name.toLowerCase().normalize("NFD").replace(/[^a-z\s]/g, "").trim().split(/\s+/).join(".");
/** What a person types to sign in, such as huda.rashwan. The account itself when the name gives nothing or is taken. */
export function loginOf(user: string, added: AddedValuer[] = []): string {
  const login = slug(personName(user, added)), first = [...Object.keys(PEOPLE), ...added.map((v) => v.user)].find((u) => slug(personName(u, added)) === login);
  return login && first === user ? login : user;
}
/** The account for what was typed: the sign-in name, or the short name such as reviewer1. */
export function accountFor(text: string, added: AddedValuer[] = []): string {
  const typed = text.trim().toLowerCase();
  return [...Object.keys(PEOPLE), ...added.map((v) => v.user)].find((u) => u === typed || loginOf(u, added) === typed) ?? typed;
}
export const initials = (name: string): string => name.split(/\s+/).map((w) => w[0] ?? "").slice(0, 2).join("").toUpperCase();
