export const TABS = [
  { slug: "findings", name: "Findings" },
  { slug: "extracted", name: "Extracted data" },
  { slug: "recalculation", name: "Recalculation" },
  { slug: "benchmark", name: "Benchmark" },
  { slug: "variance", name: "Variance" },
  { slug: "governance", name: "Governance" },
  { slug: "loan", name: "Loan" },
  { slug: "decision", name: "Decision" },
  { slug: "memo", name: "Credit memo" },
] as const;
export type TabSlug = (typeof TABS)[number]["slug"];

/** The tab that explains a rule group. */
export const TAB_OF: Record<string, TabSlug> = { RC: "recalculation", BM: "benchmark", VR: "variance", GV: "governance" };
