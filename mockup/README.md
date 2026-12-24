# CVA mockup

Clickable mockup of Demo 1 in the Version 2 design. No backend, and sign-in protects nothing. Plan: `docs/plan/mockup-screens.md`.

    npm install     # first time only
    npm run dev     # http://localhost:3100
    npm test        # data against CVA-SPEC.md and the Version 2 figures

The demo starts without report R1: upload it with "Use sample report R1" on the Upload page. The audit log records what you do in the browser tab. `/login?reset=1` takes everything back to the start.

You can also upload your own PDF: choose it, type a title if you want one, and click "Upload". It is read in the browser with PDF.js, checked by rules without AI or OCR, and shown as R10, R11 and so on. The file is not sent anywhere and is kept until the tab is closed. Use fictional files only. To try it, use a PDF from `report/pdf/`: R1 to R8, `test-matched-land.pdf` (a new report on a known property, five findings, every tab filled), `test-matched-land-corrected.pdf` (the same report corrected, for "Upload new version"), `test-other-layout.pdf` (another layout, five findings) or `test-not-a-valuation.pdf` (refused). To replace your own report with a corrected PDF, open it and use "Upload new version": it keeps its number, and earlier versions stay available. Every report has a "Download findings report" button that makes a PDF.

Users: `reviewer1`, `head1`, `auditor1`, with any password. Two review pages are not in the menu: `/reference/benchmark-states` and `/reference/access`.

The reports R1 to R8 are synthetic. To rebuild them after a change in `report/facts.py` (needs reportlab, Pillow and Poppler):

    python report/make_reports.py
    python report/make_test_pdfs.py    # the four test PDFs, needs reportlab only
