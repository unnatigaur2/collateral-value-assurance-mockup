// T39: who borrowed. All of it is made up (illustrative): references only, no person names.
// Field names follow CVA-SPEC.md §9 (loan, borrower_group) and §10 (MX-4).
import { LOANS, type Loan } from "./loans.ts";

export interface Details { borrower: string; category: string; group: string; groupName: string; purpose: string; start: string; original: number }

// Groups with more than one loan. Every other loan has a group of its own.
const SHARED: Record<string, string[]> = {
  "GRP-0118": ["LN-1009", "LN-1010", "LN-1013", "LN-1014", "LN-1023", "LN-1034"],
  "GRP-0742": ["LN-1001", "LN-1019", "LN-1031", "LN-1036"],
  "GRP-1001": ["LN-1002", "LN-1011"],
  "GRP-1002": ["LN-1004", "LN-1032"],
  "GRP-1003": ["LN-1024", "LN-1025"],
  "GRP-1004": ["LN-1028", "LN-1029"],
  "GRP-1005": ["LN-1037", "LN-1038", "LN-1040"],
};
/** The groups the scorecard watches (GV-02). */
const WATCHED = ["GRP-0118", "GRP-0742"];

const PEOPLE = ["Qatari", "Resident", "Non-resident"], COMPANIES = ["Qatari company", "Resident company"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const groupRef = (ref: string): string => Object.keys(SHARED).find((g) => SHARED[g]?.includes(ref)) ?? `GRP-${Number(ref.slice(3)) + 1000}`;

export function detailsOf(l: Loan): Details {
  const i = Number(l.ref.slice(3)) - 1001, group = groupRef(l.ref);
  const home = l.type === "Apartment" || l.type === "Villa", land = l.type === "Vacant land";
  const categories = home ? PEOPLE : COMPANIES;
  return {
    borrower: `BR-${5001 + i}`,
    category: categories[i % categories.length] ?? "",
    group,
    groupName: `Sample Group ${group.slice(4)}`,
    purpose: home ? "Residential" : land ? "Other corporate" : "Investment or commercial",
    start: `15 ${MONTHS[(i * 5) % 12]} ${2019 + (i % 6)}`,
    original: Math.ceil(l.owed / (0.72 + (i % 5) * 0.04) / 10_000) * 10_000,
  };
}

/** The other sample loans of the loan's group. */
export const groupOf = (l: Loan, loans: Loan[] = LOANS): Loan[] => loans.filter((x) => x.ref !== l.ref && groupRef(x.ref) === groupRef(l.ref));

/** FR-6-12: watched groups where one firm values more than 80% of the group's collateral value. */
export function concentration(loans: Loan[]): [string, string, number][] {
  return WATCHED.flatMap((group): [string, string, number][] => {
    const own = loans.filter((l) => groupRef(l.ref) === group);
    const total = own.reduce((a, l) => a + l.value, 0);
    const byFirm = new Map<string, number>();
    for (const l of own) byFirm.set(l.firm, (byFirm.get(l.firm) ?? 0) + l.value);
    const [firm, value] = [...byFirm].sort((a, b) => b[1] - a[1])[0] ?? ["", 0];
    const share = (value / total) * 100;
    return share > 80 ? [[group, `${own.length} properties, mainly Valuer ${firm}`, Math.round(share)]] : [];
  });
}
