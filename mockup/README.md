# CVA mockup

Clickable mockup of Demo 1 in the Version 2 design, plus Features 3 and 4 as mockup only. Sign-in protects nothing. Only the Compliance check screen talks to the real application. Plan: `docs/plan/mockup-screens.md`.

    npm install     # first time only
    npm run dev     # http://localhost:3100
    npm test        # data against CVA-SPEC.md and the Version 2 figures

The demo starts without report R1: upload it with "Use sample report R1" on the Upload page. The audit log records what you do in the browser tab. `/login?reset=1` takes everything back to the start.

You can also upload your own PDF: choose it, type a title if you want one, and click "Upload". It is read in the browser with PDF.js, checked by rules without AI or OCR, and shown as R10, R11 and so on. The file is not sent anywhere and is kept until the tab is closed. Use fictional files only. To try it, use a PDF from `report/pdf/`: R1 to R8, `Al-Wakra-land-valuation.pdf` (a new report on a known property, five findings, every tab filled), `Al-Wakra-land-valuation-corrected.pdf` (the same report corrected, for "Upload new version"), `Al-Khor-villa-appraisal.pdf` (another layout, five findings) or `Maintenance-plan-2027.pdf` (refused). To replace your own report with a corrected PDF, open it and use "Upload new version": it keeps its number, and earlier versions stay available. Every report has a "Download findings report" button that makes a PDF.

Users, with any password: `huda.rashwan` (Reviewer), `faris.jaberi` (Head of Valuation), `mona.khoury` (Auditor), and the valuers `omar.shahin` (Qimran Surveyors) and `lina.barakat` (Marsoud Valuers). The short names `reviewer1`, `head1`, `auditor1`, `valuer06` and `valuer03` also work. All names are fictional (`data/names.ts`). `head1` can add a valuer of another firm on the Valuer scorecard: for Lawzan Valuers use `report/pdf/Lawzan-valuation-licence.pdf` and `Lawzan-qualification-certificate.pdf`, then sign in with the username that the screen shows, in the same tab. After a request for LN-1030, send `Umm-Salal-land-valuation-Lawzan.pdf`. Two review pages are not in the menu: `/reference/benchmark-states` and `/reference/access`.

The reports R1 to R8 are synthetic. To rebuild them after a change in `report/facts.py` (needs reportlab, Pillow and Poppler):

    python report/make_reports.py
    python report/make_test_pdfs.py    # the test PDFs, needs reportlab only

## Portfolio, review decision and credit memo

One set of 40 sample loans (`data/loans.ts`) feeds these screens. `reviewer1` decides on a report in its Decision tab, `head1` finds it at the top of Reports and approves it, and the approved value then counts in the Portfolio, the Stress test and the Revaluation list. Decisions stay in the browser tab, so sign out and in again in the same tab. `/login?reset=1` clears them.

On the Revaluation list, `head1` can request a revaluation from a valuer firm. It becomes an assignment of that firm. To try it, request LN-1030 from Qimran Surveyors, then send `report/pdf/Umm-Salal-land-valuation-Qimran.pdf` as `valuer06` in the same tab. Once the Head approves it, the property leaves the list.

## Compliance check screen

The Run buttons make real attempts on the main CVA application in Docker on the same laptop (`lib/proof-run.ts`). Before the demo, run `make up` in the main repository. The site answers on this laptop only. Test 6 reads the check results of `main` from GitHub, so it needs internet access.
