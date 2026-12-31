# Mockup site: screens and tasks

Status: T1 to T38 done.

A clickable mockup of Demo 1, plus Features 3 and 4 as mockup only, that follows the "Version 2" boards of the design canvas "Collateral Value Assurance — Wireframes". It has no backend, database or LLM: all data is sample data in the code, or read from a PDF that the user uploads in the browser. Only the Compliance check screen contacts the real CVA application. It is not the product build, which stays in `docs/plan/build-order.md`.

**Sources:** the 15 Version 2 boards; CVA-SPEC.md §4.1 (roles), §11.5 (R1–R8), §12 (modules), §13 (UI), §20 (demo storyline).

## 1. Ground rules

| Topic | Rule |
|---|---|
| Location | New folder `mockup/`. `frontend/` is not touched: FE-001 and its tests require an empty start page there |
| Stack | Next.js App Router, React and strict TypeScript, at the versions in `frontend/package.json` |
| Styling and charts | Version 2's own CSS and hand-drawn charts are carried over. Tailwind, shadcn/ui and Recharts (ADR-0006) are left out, because using them would mean redrawing the design |
| Left out (product owner's instruction) | Security controls, the tester and code-reviewer agents, `/change` records. Sign-in is simulated and protects nothing. Exception: the Compliance check and Standards screens |
| Still applies | UI wording of §2.1, "Simulated feed" labels, no real bank, firm or person names |
| Page footer (product owner's instruction) | The §13.1 footer is left out of the screens; the findings PDF keeps it. The login page and the side menu say "Prototype · sample data". CVA-SPEC.md keeps the footer |
| Severity names | On screen, red findings are called High and amber findings Medium. CVA-SPEC.md keeps red and amber |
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
- Version 2 shows R1 in the inbox from the start. In the site R1 appears after its upload (T16), so the nine sample audit entries name R4 instead of R1.
- `risk1` and `admin1` get the ordinary "Sign-in failed" message. Neither role has a business screen in this version, and Version 2 draws none for them.
- The audit log records what the user does in this browser tab (T17). The chain check and the export of anchors are simulated.
- The user's own PDFs become R10, R11 and so on. They are read in the browser with PDF.js and stay there until the tab is closed or the demo is reset. The product renders page images on the server (FR-9-1); the mockup has no server side, so it draws the pages from the file.
- Values of an uploaded PDF are found by their usual wordings, not by an LLM (FR-1-5), so a report with unusual wordings gives more "Not found" values. CK-17, 20, 22, 23 and 27 need an LLM and read "Not checked". So does CK-11, because the simulated panel register holds firms only.
- There is no OCR (FR-1-4): scanned pages are shown but not read, and a file with only scans is refused. The virus scan of an uploaded file is simulated (FR-1-2).
- The "Download findings report" PDF (T22) is an addition for the mockup. The spec has no such export.
- R1's Extracted data tab keeps the 12 fields of Version 2. The other reports show 21 or more of the fields in Table M1-A.
- The canvas loads Open Sans from Google. The site bundles the font, so it works offline (DP9).

### Upload list and new versions (T25 to T28, approved 24 Dec 2026)

**Upload list**
- Leaving the Upload page clears the files that are Ready or Refused. Files that are waiting or running go on, and stay in the list.
- A file that becomes Ready or Refused while the user is on another page is shown on the next visit, so no result is missed.
- Reports stay in the inbox. The sample row of R1 follows the same rule (T30).

**New version of a report**
- "Upload new version" is on the user's own reports (R10 onwards), for the Reviewer and the Head, as for any upload (§4.1). R1 to R8 are fixed samples and do not have it. It takes one PDF.
- The file goes through the same stages, limits and checks as a new upload, on the Upload page. The report keeps its number and becomes "Version 2", then 3 and so on.
- A new version must be for the same plot number. If it has another one, or none, it is refused: "This PDF is for another plot, or states no plot number. Upload it as a new report." If the current version states no plot number, there is nothing to compare, so any plot is accepted.
- When a file is refused for any reason, the current version stays as it is.
- Earlier versions are kept and can be opened in all six tabs, with their own file, findings and findings report. A notice says "Version 1 of 2, replaced by a newer version" and links to the latest. Nothing is overwritten or deleted.
- The inbox, its counts and "Red per upload" on the scorecard use the latest version only.
- The findings report PDF names its version when the report has more than one.
- The audit log records "Uploaded new version" and "Report ready", and "Viewed report" for an earlier version, each with the report and version number.
- Versions survive a refresh and are removed with the other uploads: when the tab is closed or the demo is reset.
- This is an addition for the mockup. CVA-SPEC.md does not describe new versions (Q-15).

**Reading fixes**
- A phrase that runs over a line break is found as if it were on one line, and both lines are highlighted. Table cells and separate paragraphs are not joined.
- A PDF without any text is refused with: "This PDF has no readable text. It may be a scan, or it was made with Print to PDF. This prototype has no OCR. Export the PDF again from the original document."

### Report title and a clean Upload page (T29 and T30, approved 24 Dec 2026)

**Report title**
- After the user chooses files, each file is listed with a "Report title (optional)" field, a "Remove" button and one "Upload" button for all. Processing starts only after "Upload".
- An empty title gives the automatic one, as now: property type and district from the PDF. A title has at most 80 characters.
- The title is shown in the inbox, on the report and in the findings report PDF, with the property type and district below it. The inbox search finds it.
- A new version keeps the title of the report, so "Upload new version" does not ask for one. R1 to R8 keep their names.
- Leaving the Upload page discards files that were chosen but not uploaded.
- This is an addition for the mockup. CVA-SPEC.md has no report title.

**Clean Upload page**
- The sample row of R1 is cleared like the user's own files: once R1 is Ready and the user leaves the Upload page, the row is gone on return. R1 stays in the inbox.

### Features 3 and 4, Compliance check (approved 24 Dec 2026)

Mockup only. CVA-SPEC.md does not describe Features 3 and 4. Source: the old full specification, v3.1.3, M7 to M9.

| # | Screen | Route | Who sees it |
|---|---|---|---|
| 15 | Compliance check | `/proof` | Head, Auditor |
| 16 | Standards | `/standards` | Head, Auditor |
| 17 | Portfolio | `/portfolio` | Head, Auditor |
| 18 | Stress test | `/stress` | Head, Auditor |
| 19 | Revaluation list | `/revaluation` | Head, Auditor |
| 20 | Review decision | `/reports/[id]/decision` | Reviewer, Head, Auditor |
| 21 | Credit memo | `/reports/[id]/memo` | Reviewer, Head, Auditor |

- One set of 40 sample loans feeds screens 17 to 21. Eight are the loans of R1 to R8, with the figures already in the mockup.
- Loan-to-value = outstanding loan / current accepted value.
- Limit: 80%, labelled "Sample limit, to be set by the bank".
- The Auditor can only view.
- Every decision is recorded in the audit log.
- `/login?reset=1` clears decisions.

### Loan and borrower panel (T39, approved 29 Dec 2026)

A panel on each report that shows the loan the property secures and who borrowed it. Field names come from CVA-SPEC.md §9 (`loan`, `borrower_group`) and §10 (MX-4).

**Where and who**
- In the report header, on all tabs, closed at first. A "Loan and borrower" button opens it.
- Reviewer, Head and Auditor see it, as they see the report. It is view only.
- The panel is labelled "Simulated feed".

**Fields**

| Group | Field |
|---|---|
| Loan | Loan reference, purpose, start date, original amount, outstanding amount, loan-to-value |
| Borrower | Borrower reference, category |
| Borrower group | Group reference, group name, other sample loans of the group (reference, property, outstanding amount) |

- Purpose: residential, investment or commercial, other corporate.
- Category: Qatari, Qatari company, resident, resident company, non-resident.
- Loan-to-value is the same figure as on the Portfolio, so it follows an approved decision.

**Data**
- Added to the 40 sample loans, all made up and marked illustrative. No person names: a borrower is a reference only (`BR-…`). Group names are fictional.
- The outstanding amount and value of each loan stay as they are. The original amount is not below the outstanding amount, and the start date is before 1 Dec 2026.
- The groups GRP-0118 (6 properties, mainly V03) and GRP-0742 (4 properties, mainly V05) of the scorecard get those numbers of sample loans. The scorecard shows the shares these loans give, so 91% and 84% may change. Both stay above 80%.
- Every other loan has a group of its own or shares a small one.

**Uploaded reports**
- The panel shows the loan of the matched property. Without a match it says "No loan found for this property."

**Audit log**
- Opening the panel records "Viewed loan details" with the report number. The entry holds no borrower reference.

**Not included**
- Borrower names, contacts or documents; repayment history; editing; a separate borrower page; loan details in the findings report PDF or the credit memo.

**Change to T39: a "Loan" tab (approved 29 Dec 2026)**
- A "Loan" tab after "Governance" replaces the header button and panel. It is a full page of the report, at `/reports/[id]/loan`.
- At the top: outstanding amount, current accepted value and loan-to-value as large figures.
- Below: the groups and fields of the table above. The other loans of the group are a table: loan, property, value, outstanding, loan-to-value.
- Added fields, as in the MX-4 loan feed (§10): property (type, district and plot number where known), and the date the figures are as of (1 Dec 2026).
- Opening the tab records "Viewed loan details".
- CVA-SPEC.md §13.2 has no loan screen, so this is an addition for the mockup. Only the field names come from the spec.

### Valuer flow (T40, approved 29 Dec 2026)

The valuer's side: what the bank asked a firm to value, sending the report, and its outcome. An addition for the mockup. CVA-SPEC.md has no valuer sign-in (§4.1) and no instruction of valuers.

**Users**
- `valuer06` (firm V06) and `valuer03` (firm V03), with any password. Role "Valuer". First screen after sign-in: My assignments.

| # | Screen | Route | Who sees it |
|---|---|---|---|
| 22 | My assignments | `/assignments` | Valuer |
| 23 | Assignment | `/assignments/[id]` | Valuer |

**Assignments (sample data, marked illustrative)**
- Each has: reference (`AS-…`), property type and district, plot number, instruction date, due date.
- `valuer06`: the plot of `Al-Wakra-land-valuation.pdf` (PLOT-0505), not yet submitted, and one more open assignment.
- `valuer03`: the property of R3, already submitted, and one open assignment that is past its due date and marked "Overdue".
- No one creates or changes these. The Head adds assignments with T44.

**Status**

| Status | When |
|---|---|
| Assigned | No report yet |
| Submitted | The report is ready and no one has decided on a finding |
| Under review | The Reviewer has started, or the Head has not yet approved, or the Head has sent it back |
| Returned | The review's outcome is "Return to the valuer" |
| Approved | The Head has approved |

**Submitting**
- The Assignment screen takes one PDF. It goes through the same stages, limits and checks as any upload, on that screen.
- The PDF must state the plot number of the assignment and the valuer's own firm. Otherwise it is refused, with the reason.
- The report gets the next number (R10, R11 and so on) and appears in the inbox like any upload.
- For a returned report, the screen shows the reviewer's reason and takes a corrected PDF, which becomes the next version. Its status is "Submitted" again.
- R3 is a fixed sample: if it is returned, the reason is shown, without an upload.

**What a valuer sees**
- Only the firm's own assignments: property, dates, status, the report number and version, the value stated in the report and, when returned, the reason.
- Not: findings, benchmark, variance, governance, recalculation, loan and borrower, other firms, scorecard, inbox, audit log. Opening one of these addresses leads back to My assignments.
- A later version that names another firm, added by the bank, is not shown: the valuer sees their firm's latest version and its status.

**Audit log**
- "Signed in", "Uploaded report", "Uploaded new version" and "Viewed assignment" are recorded with the valuer's user name.

**Same tab**
- As for decisions: sign out and in as `reviewer1` in the same tab to review. `/login?reset=1` clears submissions.

### Valuer upload without an assignment (T41, approved 29 Dec 2026)

A valuer can send a report that no assignment asked for. An addition to T40.

**Uploading**
- My assignments has an "Upload a report without an assignment" area below the table: one PDF, by "Choose file" or by dropping it on the area. It goes through the same stages, limits and checks as any upload, on that screen.
- The PDF must name the valuer's own firm. Otherwise it is refused, with the reason. No plot number is compared with the assignments.
- The report gets the next number and appears in the inbox like any upload. It is not linked to an assignment: an open assignment for the same plot stays "Assigned" or "Overdue".

**After sending**
- A second table, "Sent without an assignment", lists the firm's own reports: report number and version, file name, value stated in the report and status (Submitted, Under review, Returned or Approved, as in T40).
- A returned report shows the reviewer's reason under its row and takes a corrected PDF, which becomes the next version. The T27 plot rule and the firm rule apply.
- A valuer sees nothing more of the report than under T40.

**Audit log**
- "Uploaded report" and "Uploaded new version", with the valuer's user name.

### Valuer report details, and a shorter upload view (T42, approved 29 Dec 2026)

**Report details**
- Clicking a row in "Sent without an assignment" opens `/assignments/sent/[no]` (screen 24, Valuer only), with a way back to My assignments.
- It shows the report number, version, file name, status, the value stated in the report, the reviewer's reason when returned, the values read from the PDF each with its page and quote, and the pages of the valuer's own PDF.
- It shows the latest version that names the valuer's firm. A report of another firm, or one sent for an assignment, leads back to My assignments.
- Still not shown: findings, benchmark, variance, governance, recalculation, loan and borrower.
- Opening it records "Viewed report" with the report number and the valuer's user name.

**Upload view**
- On the valuer's screens (My assignments and Assignment), the stages of an upload disappear by themselves once the report is Ready. A refused file stays, with its reason, until "Dismiss" or until the valuer sends another file for the same assignment or report.
- The bank's Upload page does not change.

### A tab for uploads without an assignment (T43, approved 29 Dec 2026)

Changes where T41 and T42 are shown. What they do stays the same.

- A valuer's side menu has a second tab, "Without assignment", at `/sent` (screen 25, Valuer only).
- The upload area, its stages and refusals, and the table "Sent without an assignment" move there from My assignments. My assignments shows only the assignments.
- The report details move to `/sent/[no]`, with "Back to reports without an assignment". The tab stays marked as selected there.

### Request revaluation (T44, approved 30 Dec 2026)

CVA lists what is due. The Head decides when to send it.

- The Revaluation list has a "Request revaluation" button on each row, for the Head only. The Auditor can only view.
- The Head picks a valuer firm and a due date. A firm whose panel status has expired cannot be picked. The firm that valued the property last is marked "Valued it last time".
- The due date is after the fixed day of the demo, 1 Dec 2026, which is also the instruction date.
- The request becomes an assignment (AS-105 onwards) in that firm's My assignments, with status "Assigned".
- The row then shows "Requested", with the firm and the due date. A property with an open request cannot be requested again.
- A property whose new report is waiting for a decision cannot be requested. Its row shows "Review the report first".
- When the firm has sent its report, the row shows "Report received", or "Returned to the valuer" while a corrected report is awaited. The request is open until the Head approves the report.
- The report belongs to the loan of the request, so its approved value counts in the Portfolio.
- A sample loan without a report has a made-up plot number (LN-1010 has PLOT-1010), because a valuer's PDF must state the plot of its assignment (T40).
- The audit log records "Requested revaluation" with the loan number.
- `/login?reset=1` clears requests.

### Valuer feedback (T45 to T47, approved 31 Dec 2026)

**Status and own report (T45)**
- The Assignment screen shows the status as steps, and the pages of the valuer's own PDF with the values read from it.

**What to correct (T46)**
- When a report is returned, the valuer sees "What to correct": the findings the reviewer accepted, each with its page and quote. This changes T40 and T42, where the valuer sees no findings.
- Checklist and recalculation findings are shown in full. Benchmark and variance findings only say what to explain, without the bank's figures.
- Governance findings, loan details, overridden findings and the reviewer's override reasons are not shown.
- Clicking a quote, or a value with a page number, shows it in the valuer's own PDF. The list beside it marks the same value, if it has one.

**Add a valuer (T47)**
- The Head can add a valuer from the Valuer scorecard, at `/valuers/add` (screen 26, Head only). The firm comes from the simulated panel register. An expired firm, or one that already has a valuer with access, cannot be chosen.
- The Head enters the name and email address, and adds documents: the valuation licence (needed), the qualification certificate and the independence declaration (both optional). PDF, JPG or PNG, up to 10 MB each, checked by content. The list is a sample: the bank decides which documents it needs.
- The Head confirms that the licence matches the registration number and expiry date of the register, and sends an invitation. The invitation is simulated: no email is sent.
- The documents stay in the browser. The Head and the valuer can view them.
- The new valuer signs in with the number of the firm, for example `valuer09` for V09. The first sign-in opens My profile, later ones My assignments. The status goes from "Invited" to "Active" at the first sign-in.
- My profile, at `/profile` (screen 27, Valuer only), shows the valuer's details and documents. Only the bank can change them.
- The audit log records "Invited valuer" and "Viewed valuer document".
- `/login?reset=1` clears the added valuers.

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

### Stage 5: Real upload
- [x] **T16 Upload of R1.** R1 is hidden until "Use sample report R1" has run through the stages. All counts follow the reports shown. *Check:* 8 reports become 9, with R1 first, marked "Just now".
- [x] **T17 Live audit log.** Sign-in, sign-out, upload, report, page, scorecard and CSV export are recorded above the sample entries, from 4,219. `/login?reset=1` clears everything. *Check:* the auditor sees what the reviewer and the head did in the same tab.
- [x] **T18 Read an uploaded PDF** with PDF.js, in the browser only. *Check:* a PDF up to 50 MB and 150 pages opens; damaged and password-protected files get a clear message.
- [x] **T19 Find the values** with page and quote. *Check:* values from the R1 to R8 PDFs match their facts, except R6's scanned page.
- [x] **T20 Run the business rules.** Rules that need AI, OCR or bank data that is not there read "Not checked", with the reason. *Check:* the R1 to R8 PDFs give the findings of §11.5, except those.
- [x] **T21 Show the new report** as R10 in the inbox and in all six tabs. *Check:* no tab is empty without a reason.
- [x] **T22 Findings report as PDF.** *Check:* same findings, pages and quotes as on the screen.
- [x] **T23 Two test PDFs:** a report in another layout, and one that is not a valuation report. *Check:* the first is checked as far as possible, the second is refused.
- [x] **T24 Tests and walkthrough** as the three users in one tab.

### Stage 6: Upload list and new versions
- [x] **T25 Clear the upload list** when the user leaves the page. *Check:* finished and refused files are gone on return; a running file goes on and still becomes a report.
- [x] **T26 Reading fixes:** phrases over a line break, and the message for a PDF without text. *Check:* "intended user" over two lines gives no CK-01 finding, and the findings of all other test PDFs stay the same.
- [x] **T27 New version of a report.** *Check:* a corrected PDF of R10 becomes version 2 of R10, version 1 still opens with its own findings, counts use version 2, and a PDF for another plot is refused.
- [x] **T28 Test PDF and walkthrough:** a corrected version of `Al-Wakra-land-valuation.pdf`, without the RC-01 error. *Check:* RC-01 is in version 1 and not in version 2.

### Stage 7: Report title and a clean Upload page
- [x] **T29 Report title** when uploading. *Check:* a typed title is shown in the inbox, on the report and in the PDF, an empty one gives the automatic title, and version 2 keeps the title.
- [x] **T30 Clear the R1 row** after it is Ready and the user leaves the page. *Check:* Upload, Reports, Upload shows only the empty drop area and the rejected-file example.

### Stage 8: Features 3 and 4, Compliance check
- [x] **T31 Compliance check and Standards.** *Check:* with CVA off, no test shows Blocked.
- [x] **T32 Sample loans.** *Check:* all screens show the same totals.
- [x] **T33 Stress test,** "The Pearl and Lusail apartments −15%". *Check:* R2 goes from 69.2% to 81.4% and R3 from 72.0% to 84.6%, both over the limit.
- [x] **T34 Portfolio:** total value, properties, valuations older than 12 months, loans over the limit or within 5 points of it.
- [x] **T35 Review decision:** accept or override each finding (reason of 15 characters or more), then accept the value, adjust it or return the report. *Check:* cannot submit with an open red finding.
- [x] **T36 Approval:** the Head approves or sends back with a reason. *Check:* nobody approves their own submission, and an approved value updates the Portfolio.
- [x] **T37 Credit memo:** values, findings and decisions, loan-to-value before and after, sign-off. *Check:* figures match T32 and T36.
- [x] **T38 Revaluation list** with the reason for each property: old valuation, close to the limit, expired valuer, or second valuation missing.

### Stage 9: Loan and borrower panel
- [x] **T39 Loan and borrower panel.** *Check:* R1 to R8 show their loan with the same outstanding amount and loan-to-value as the Portfolio; an uploaded PDF without a match shows the "No loan found" message; opening the panel appears in the audit log.

### Stage 10: Valuer flow
- [x] **T40 Valuer flow.** *Check:* `valuer06` submits `Al-Wakra-land-valuation.pdf`, `reviewer1` returns it with a reason, `valuer06` sees the reason and uploads `Al-Wakra-land-valuation-corrected.pdf` as version 2, and after the Head's approval the assignment reads "Approved". A PDF for another plot or firm is refused, and `/valuers` leads back to My assignments.
- [x] **T41 Upload without an assignment.** *Check:* `valuer06` sends `Al-Wakra-land-valuation.pdf` from My assignments, it appears in the second table and in the reviewer's inbox, and AS-101 stays "Assigned"; after a return the corrected PDF becomes version 2. `valuer03` sending the same file is refused.
- [x] **T42 Valuer report details.** *Check:* after `valuer06` sends `Al-Wakra-land-valuation.pdf`, the stages disappear when it is Ready, and clicking its row shows the values and pages with no finding; `valuer03` opening that address is led back.
- [x] **T43 A tab for uploads without an assignment.** *Check:* `valuer06` uploads and opens a report under "Without assignment", My assignments has no upload area, and `reviewer1` opening `/sent` is led back.

### Stage 11: Request revaluation
- [x] **T44 Request revaluation.** *Check:* `head1` requests LN-1030 from V06, `valuer06` sees it and sends `Umm-Salal-land-valuation-Qimran.pdf`, the row shows "Report received", and after approval the property leaves the list.

### Stage 12: Valuer feedback
- [x] **T45 Status and own report on the Assignment screen.** *Check:* AS-104 shows "Overdue since 24 Nov 2026", and AS-103 shows its steps and the pages of R3.
- [x] **T46 What to correct.** *Check:* after `reviewer1` accepts the findings of `Al-Wakra-land-valuation.pdf` for AS-101 and returns it, `valuer06` sees RC-01 in full, three points to explain without the bank's figures, and no GV-03. Each quote opens at its page, and the list is gone after the corrected PDF is sent.
- [x] **T47 Add a valuer.** *Check:* `head1` adds a valuer of V09 with `Lawzan-valuation-licence.pdf`, `valuer09` signs in and lands on My profile, and after a request for LN-1030 sends `Umm-Salal-land-valuation-Lawzan.pdf`. V11 cannot be chosen, and `auditor1` opening `/valuers/add` is led back.

**Dependencies:** T1 → T2 → T3, then the rest. T6 comes before T7. T14 needs T6 to T12. T4, T5, T8 to T13 do not depend on each other.

**First version worth showing:** T1 to T13 matches Version 2 and closes the storyline gaps. T14 makes every report open fully.

No durations are given: estimation is off on this branch (CLAUDE.md).
