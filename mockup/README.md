# CVA mockup

Clickable mockup of Demo 1 in the Version 2 design. Sample data only: no backend, and sign-in protects nothing. Plan: `docs/plan/mockup-screens.md`.

    npm install     # first time only
    npm run dev     # http://localhost:3100
    npm test        # data against CVA-SPEC.md and the Version 2 figures

The demo starts without report R1: upload it with "Use sample report R1" on the Upload page. The audit log records what you do in the browser tab. `/login?reset=1` takes everything back to the start.

Users: `reviewer1`, `head1`, `auditor1`, with any password. Two review pages are not in the menu: `/reference/benchmark-states` and `/reference/access`.

The reports R1 to R8 are synthetic. To rebuild them after a change in `report/facts.py` (needs reportlab, Pillow and Poppler):

    python report/make_reports.py
