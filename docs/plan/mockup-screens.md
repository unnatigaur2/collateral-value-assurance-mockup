# Mockup site: screens and tasks

Status: T1 to T15 done.

A clickable mockup of Demo 1 that follows the "Version 2" boards of the design canvas "Collateral Value Assurance — Wireframes". It has no backend, database or LLM: all data is sample data in the code. It is not the product build, which stays in `docs/plan/build-order.md`.

**Sources:** the 15 Version 2 boards; CVA-SPEC.md §4.1 (roles), §11.5 (R1–R8), §12 (modules), §13 (UI), §20 (demo storyline).

## 1. Ground rules

| Topic | Rule |
|---|---|
| Location | New folder `mockup/`. `frontend/` is not touched: FE-001 and its tests require an empty start page there |
| Stack | Next.js App Router, React and strict TypeScript, at the versions in `frontend/package.json` |
| Styling and charts | Version 2's own CSS and hand-drawn charts are carried over. Tailwind, shadcn/ui and Recharts (ADR-0006) are left out, because using them would mean redrawing the design |
| Left out (product owner's instruction) | Security controls, the tester and code-reviewer agents, `/change` records. Sign-in is simulated and protects nothing |
| Still applies | UI wording of §2.1, "Simulated feed" labels, the §13.1 footer, no real bank, firm or person names |
| Data | Sample figures only. Any figure not in the canvas or the spec is marked illustrative in the data file |

## 2. Screens

Version 2 is one app opened at 15 places. In the site that becomes 5 pages, a 6-tab workspace and 2 reference pages.

| # | Screen | Route | Version 2 board | Who sees it | Modules |
|---|---|---|---|---|---|
| 1 | S1 Login | `/login` | V2Login | Everyone | – |
| 2 | S3 Report inbox | `/reports` | V2Inbox | Reviewer, Head, Auditor | M1 |
| 3 | S3 Upload and processing | `/upload` | V2Upload | Reviewer, Head | M1 |
| 4 | S4 Findings | `/reports/[id]/findings` | V2Workspace | Reviewer, Head, Auditor | M1–M6 |
| 5 | S4 Extracted data | `/reports/[id]/extracted` | V2Extracted | same | M1 |
| 6 | S4 Recalculation (comparison and income) | `/reports/[id]/recalculation` | V2Recalc, V2RecalcIncome | same | M3 |
| 7 | S5 Benchmark | `/reports/[id]/benchmark` | V2Benchmark | same | M4 |
| 8 | S4 Variance | `/reports/[id]/variance` | V2Variance | same | M5 |
| 9 | S4 Governance | `/reports/[id]/governance` | V2Governance | same | M6 |
| 10 | S6 Valuer scorecard | `/valuers` | V2Scorecard | Head, Auditor | M6 |
| 11 | S6 Firm detail | `/valuers/[code]` | V2Firm | Head, Auditor | M6 |
| 12 | S10 Audit log | `/audit` | V2Audit | Auditor | – |
| 13 | Benchmark, other states | `/reference/benchmark-states` | V2BenchStates | Review page, not in the menu | M4 |
| 14 | Who sees what | `/reference/access` | V2Access | Review page, not in the menu | – |

First screen after sign-in: `reviewer1` inbox, `head1` scorecard, `auditor1` audit log.

## 3. What Version 2 contained before T14

✓ = drawn with content, NA = "not applicable" message, – = placeholder text "[… to be supplied]".

| Report | Findings | Document | Extracted | Recalculation | Benchmark | Variance | Governance |
|---|---|---|---|---|---|---|---|
| R1 | ✓ | 10 of 24 pages | ✓ | ✓ | – | partly | ✓ |
| R2 | ✓ | – | – | – | – | – | – |
| R3 | ✓ | – | – | – | ✓ | – | – |
| R4 | ✓ | – | – | ✓ | NA | – | – |
| R5 | ✓ | – | – | – | – | – | ✓ |
| R6 | ✓ | – | – | NA | NA | ✓ | – |
| R7 | ✓ | – | – | – | NA | – | – |
| R8 | ✓ | – | – | – | – | – | – |

Only R1 findings have a quote and highlight. On the scorecard, only V03 has a deviation history and recent valuations.

### How the gaps were filled (T14)

- R1 to R8 each have a synthetic valuation report of 22 to 25 pages (`mockup/report/`). Facts, comparables, quotes and highlights come from these reports.
- Benchmark figures of R1, R2, R5 and R8, the valuation history of R2 to R5, R7 and R8, the index changes and the other 11 firms' histories are illustrative. They stay inside the limits of §12, so only the findings of §11.5 appear. `npm test` checks this.

### Differences from the spec

- Version 2 has a ninth report, R9, still processing. The spec has R1–R8 only. Kept as an illustrative row, because it shows the processing state.
- R1 is already in the inbox when the storyline uploads it. Kept as in Version 2.
- `risk1` and `admin1` get the ordinary "Sign-in failed" message. Neither role has a business screen in this version, and Version 2 draws none for them.
- The audit log shows the nine sample entries of Version 2. It does not record what the viewer does in the mockup, and the export of anchors is only a message.
- R1's Extracted data tab keeps the 12 fields of Version 2. The other reports show 21 or more of the fields in Table M1-A.
- The canvas loads Open Sans from Google. The site bundles the font, so it works offline (DP9).

## 4. Tasks

In build order. Each is done when its check passes in the browser at 1440×900.

### Stage 1: Base
- [x] **T1 Project.** `mockup/` with Next.js, strict TypeScript, the bundled font and the Version 2 CSS, light and dark. *Check:* it builds and starts with one command.
- [x] **T2 Sample data.** Typed data files for reports, findings, firms, peer sales and audit entries, copied from Version 2. *Check:* red, amber and info findings per report match CVA-SPEC §11.5.
- [x] **T3 Shell and sign-in (screen 1).** Side menu, role, theme, footer, sign out, menu per role. *Check:* each of the three users lands on the right screen and sees only their menu.

### Stage 2: Report QA
- [x] **T4 Inbox (screen 2).** Tiles, search, filters, sort, list and table, findings by check type; loading, empty, no-match and error states. *Check:* every filter works and R1–R8 open.
- [x] **T5 Upload (screen 3).** Drop area, accepted and rejected files, the nine §13.3 stages running to Ready. *Check:* R1 runs through and opens.
- [x] **T6 Findings and document viewer (screen 4).** Page strip, zoom, highlight, line from quote to finding, keyboard steps. *Check:* selecting RC-01 on R1 jumps to page 16 and highlights the quote.
- [x] **T7 Extracted data (screen 5).** Verified, unverified and not-found values; R6 scanned page; R8 injection note. *Check:* R1, R6 and R8 show their cases.
- [x] **T8 Recalculation (screen 6).** R1 comparison, R4 income, R6 completeness only, R3 restricted-marketing value. *Check:* R1 shows +6.25% and R4 shows +7.20%.

### Stage 3: Valuer insight
- [x] **T9 Benchmark (screens 7 and 13).** Distribution, comparables, confidence, lineage, and the other states. *Check:* R3 shows P92 and +24.0%; R4, R6 and R7 show the BM-NA text.
- [x] **T10 Variance (screen 8).** Timeline and side-by-side values. *Check:* R6 shows +22.0% against the second valuation.
- [x] **T11 Governance (screen 9).** Rotation chain and exposure against the threshold. *Check:* R1 shows GV-01 and R5 shows GV-03.
- [x] **T12 Scorecard and firm detail (screens 10 and 11).** Chart, table, borrower groups, CSV file of the sample data. *Check:* only V03 is flagged and V11 shows as expired.

### Stage 4: Finish
- [x] **T13 Audit log and access page (screens 12 and 14).** Filters and simulated chain check. *Check:* each filter works.
- [x] **T14 Fill the "–" cells of section 3** with illustrative figures, inside the tolerances of §11.5 so that no unplanned finding appears. *Check:* no "[… to be supplied]" text is left.
- [x] **T15 Walk through the seven storyline steps (§20)** as the three users, and compare each screen with its Version 2 board. *Check:* all seven steps work without a dead end.

**Dependencies:** T1 → T2 → T3, then the rest. T6 comes before T7. T14 needs T6 to T12. T4, T5, T8 to T13 do not depend on each other.

**First version worth showing:** T1 to T13 matches Version 2 and closes the storyline gaps. T14 makes every report open fully.

No durations are given: estimation is off on this branch (CLAUDE.md).
