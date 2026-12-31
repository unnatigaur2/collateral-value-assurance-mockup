"""Makes ten PDFs to try the upload with. Everything in them is fictional.

Al-Khor-villa-appraisal.pdf    a valuation report with another look and other wordings than R1 to R8
Al-Wakra-land-valuation.pdf    a valuation report on a property of the simulated bank data, with findings on every tab
Al-Wakra-land-valuation-corrected.pdf  the same report with the value corrected, to upload as its version 2
Pearl-apartment-valuation.pdf and Pearl-apartment-valuation-corrected.pdf  for assignment AS-102 of the valuer flow
Umm-Salal-land-valuation-Qimran.pdf  for a revaluation request of LN-1030 to Valuer V06
Umm-Salal-land-valuation-Lawzan.pdf  the same report by Valuer V09, for a valuer that the Head has added
Lawzan-valuation-licence.pdf and Lawzan-qualification-certificate.pdf  documents to add a valuer of V09 with
Maintenance-plan-2027.pdf a document that is not a valuation report

Run: python report/make_test_pdfs.py (needs reportlab)
"""
from pathlib import Path

from facts import FIRMS, SIGNERS, registration
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import BaseDocTemplate, Frame, NextPageTemplate, PageBreak, PageTemplate, Paragraph, Spacer, Table, TableStyle

OUT = Path(__file__).parent / "pdf"
TEAL = colors.HexColor("#0F4C4A")
BODY = ParagraphStyle("body", fontName="Times-Roman", fontSize=11.5, leading=17, spaceAfter=9)
HEAD = ParagraphStyle("head", parent=BODY, fontName="Times-Bold", fontSize=17, leading=22, textColor=TEAL, spaceBefore=8)
SUB = ParagraphStyle("sub", parent=BODY, fontName="Times-Bold", fontSize=12.5, spaceBefore=6)
FOOT = "Synthetic demo document. Fictional property, firm and people."


def grid(rows, widths, header=False):
    style = [("FONT", (0, 0), (-1, -1), "Times-Roman", 10.5), ("LINEBELOW", (0, 0), (-1, -1), 0.4, colors.lightgrey), ("TOPPADDING", (0, 0), (-1, -1), 6), ("BOTTOMPADDING", (0, 0), (-1, -1), 6)]
    if header:
        style += [("BACKGROUND", (0, 0), (-1, 0), TEAL), ("TEXTCOLOR", (0, 0), (-1, 0), colors.white), ("FONT", (0, 0), (-1, 0), "Times-Bold", 10.5)]
    return Table(rows, colWidths=widths, style=TableStyle(style), hAlign="LEFT")


def write(name, title, story):
    def foot(canvas, doc):
        canvas.setFont("Times-Roman", 9)
        canvas.drawString(60, 30, FOOT)
        canvas.drawRightString(canvas._pagesize[0] - 60, 30, str(doc.page))

    doc = BaseDocTemplate(str(OUT / name), title=title, author="Synthetic", invariant=1)
    pages = [PageTemplate(id=i, pagesize=(w, h), onPage=foot, frames=[Frame(60, 50, w - 120, h - 110, 0, 0, 0, 0)]) for i, (w, h) in (("tall", A4), ("wide", landscape(A4)))]
    doc.addPageTemplates(pages)
    doc.build(story)
    print("made", OUT / name)


def p(*texts):
    return [Paragraph(t, BODY) for t in texts]


def other_layout():
    # Planted: inspection 126 days before the valuation (CK-06), report 37 days after it (CK-07), comparables over
    # 12 months old (CK-19), one adjusted rate that does not follow (RC-02), no registration number (CK-09).
    # The plot is in no feed, so the checks that need the bank's data read "Not checked".
    story = [
        Paragraph("Property appraisal", ParagraphStyle("t", parent=HEAD, fontSize=30, leading=38)), Spacer(1, 12),
        grid([["Prepared for", "The Bank, Collateral Department"], ["Prepared by", FIRMS["V12"]], ["Date of valuation", "14 October 2026"], ["Date of issue", "20 November 2026"], ["Plot number", "PLOT-0912"]], [150, 300]),
        Spacer(1, 20), *p("This document was written for a software demonstration. The property, the firm, the people and all figures are fictional."), PageBreak(),
        Paragraph("Terms of engagement", HEAD), *p("We were instructed by the Bank on 1 October 2026. The Bank is our client and the sole intended user of this appraisal.", "The purpose of the valuation is loan security.", "We confirm that we have no conflict of interest in this matter."),
        Paragraph("Basis", SUB), *p("The figure in this appraisal is given on the basis of Market Value, in Qatari Riyals."),
        Paragraph("The property", HEAD), *p("The property comprises a detached villa located in Al Khor. It has five bedrooms, a garden and covered parking for two cars.", "The date of inspection was 10 June 2026. It was a full inspection, inside and outside.", "The villa is in fair condition. The roof was renewed four years ago.", "Tenure: freehold. The title was not investigated."),
        Paragraph("Size", SUB), *p("The site area is 12,916.70 sq ft according to the title plan. The gross floor area is 480 sqm."),
        NextPageTemplate("wide"), PageBreak(),
        Paragraph("Market evidence", HEAD),
        grid([["Ref.", "Sale date", "Rate per sqm", "Size, sqm", "Adj. location", "Adj. size", "Adjusted rate per sqm"], ["TX-00911", "02/09/2025", "5,300", "1,150", "+2%", "+1%", "5,459"], ["TX-00912", "18/09/2025", "5,650", "1,240", "-4%", "0%", "5,424"], ["TX-00913", "11/02/2026", "5,480", "1,180", "+1%", "+1%", "5,790"]], [90, 90, 95, 80, 90, 80, 140], header=True),
        Spacer(1, 14), *p("The first two sales are the most similar to the property. The third one is on a quieter road."),
        NextPageTemplate("tall"), PageBreak(),
        Paragraph("Appraisal", HEAD), *p("We used the comparison method. From the evidence we adopt a rate of QAR 5,500 per sqm for the site.", "In our opinion the market value of the property is QAR 6.6 million (Qatari Riyals six million six hundred thousand)."),
        Paragraph("What we assumed", SUB), *p("The figure is subject to the usual assumptions: good title, all permits in place and no contamination."),
        Paragraph("Signature", HEAD), grid([["Appraiser", SIGNERS["V12"]], ["Qualification", "Registered real estate valuer"], ["Signature", f"Signed by {SIGNERS["V12"]}"]], [150, 300]),
    ]
    write("Al-Khor-villa-appraisal.pdf", "Property appraisal (synthetic)", story)


def matched_land(name, value, words, issued):
    # The plot, the type and the district are those of R5, so the benchmark, variance and governance checks run too.
    # Planted: 3,900 x 10,000 sqm is 39.0 million, not 39.9 (RC-01); 16.7% above the peer median (BM-01); TX-00955 is in
    # no bulletin (BM-02); +18.0% since the previous valuation, index +2.2% (VR-01); exposure above the threshold (GV-03).
    # The corrected report has the value 39.0 million, so RC-01 is gone. "intended user" runs over a line break on purpose.
    story = [
        Paragraph("Land valuation report", ParagraphStyle("t", parent=HEAD, fontSize=30, leading=38)), Spacer(1, 12),
        grid([["Client", "The Bank"], ["Prepared by", FIRMS["V06"]], ["Valuation date", "23 November 2026"], ["Report date", issued], ["Plot number", "PLOT-0505"], ["Market value", f"QAR {value}"]], [150, 300]),
        Spacer(1, 20), *p("This document was written for a software demonstration. The property, the firm, the people and all figures are fictional."), PageBreak(),
        Paragraph("Instruction", HEAD), *p("We were instructed by the Bank on 16 November 2026. The Bank is our client and the only intended user of this report.", "The valuation is required for secured lending.", "We are independent of the Bank, the borrower and the owner."),
        Paragraph("Basis of value", SUB), *p("The property is valued on the basis of Market Value, in Qatari Riyals."),
        Paragraph("The land", HEAD), *p("The property is a plot of vacant land located in Al Wakra. It is level, regular in shape and has surfaced roads on two sides.", "The land was inspected on 19 November 2026. It was a full inspection on foot.", "The plot is in good condition and ready for development. No waste or old foundations were seen.", "The land is held freehold. The land area is 10,000 sqm according to the title plan."),
        grid([["Permitted use", "Residential villas"], ["Services", "Electricity and water in the road"]], [150, 300]), PageBreak(),
        Paragraph("Comparable sales", HEAD),
        grid([["Ref.", "Sale date", "Size, sqm", "Rate per sqm", "Adjustment", "Adjusted rate"], ["TX-00301", "18 Feb 2026", "9,400", "3,400", "+5%", "3,570"], ["TX-00302", "6 May 2026", "8,800", "3,620", "+3%", "3,729"], ["TX-00955", "21 Jul 2026", "10,300", "3,900", "+2%", "3,978"]], [75, 85, 75, 85, 75, 80], header=True),
        Spacer(1, 14), *p("The first sale has a road on one side only. The second is further from the main road. The third is slightly irregular in shape, and we give it the most weight."), PageBreak(),
        Paragraph("Valuation", HEAD), *p("We used the comparison method. We adopt a rate of QAR 3,900 per sqm of land.", f"In our opinion the market value of the property is QAR {value} (Qatari Riyals {words})."),
        Paragraph("Assumptions", SUB), *p("The figure is subject to the usual assumptions: good title, no contamination and no unpaid charges.", "No special assumptions have been made."),
        Paragraph("Signature", HEAD), grid([["Valuer", SIGNERS["V06"]], ["Qualification", "Registered real estate valuer"], ["Registration number", registration("V06")], ["Signature", f"Signed by {SIGNERS["V06"]}"]], [150, 300]),
    ]
    write(name, "Land valuation report (synthetic)", story)


def as102(name, value, words, issued):
    # For assignment AS-102 of the valuer flow (T40). Planted: 18,000 x 130 sqm is 2,340,000, not 2,450,000 (RC-01).
    # The corrected report has the value that follows. The plot is in no feed.
    story = [
        Paragraph("Apartment valuation report", ParagraphStyle("t", parent=HEAD, fontSize=30, leading=38)), Spacer(1, 12),
        grid([["Client", "The Bank"], ["Prepared by", FIRMS["V06"]], ["Valuation date", "30 November 2026"], ["Report date", issued], ["Plot number", "PLOT-0731"], ["Market value", f"QAR {value}"]], [150, 300]),
        Spacer(1, 20), *p("This document was written for a software demonstration. The property, the firm, the people and all figures are fictional."), PageBreak(),
        Paragraph("Instruction", HEAD), *p("We were instructed by the Bank on 25 November 2026. The Bank is our client and the only intended user of this report.", "The valuation is required for secured lending.", "We are independent of the Bank, the borrower and the owner."),
        Paragraph("Basis of value", SUB), *p("The property is valued on the basis of Market Value, in Qatari Riyals."),
        Paragraph("The apartment", HEAD), *p("The property is an apartment located in The Pearl. It has two bedrooms and one parking space.", "The apartment was inspected on 27 November 2026. It was a full inspection, inside and outside.", "The apartment is in good condition.", "The apartment is held freehold. The unit area is 130 sqm according to the title plan."), PageBreak(),
        Paragraph("Comparable sales", HEAD),
        grid([["Ref.", "Sale date", "Size, sqm", "Rate per sqm", "Adjustment", "Adjusted rate"], ["TX-00411", "12 Aug 2026", "125", "17,500", "+2%", "17,850"], ["TX-00412", "3 Sep 2026", "134", "18,200", "0%", "18,200"], ["TX-00413", "20 Oct 2026", "128", "18,100", "-1%", "17,919"]], [75, 85, 75, 85, 75, 80], header=True),
        Spacer(1, 14), *p("All three sales are in the same district."), PageBreak(),
        Paragraph("Valuation", HEAD), *p("We used the comparison method. We adopt a rate of QAR 18,000 per sqm of unit area.", f"In our opinion the market value of the property is QAR {value} (Qatari Riyals {words})."),
        Paragraph("Assumptions", SUB), *p("The figure is subject to the usual assumptions: good title and no unpaid charges.", "No special assumptions have been made."),
        Paragraph("Signature", HEAD), grid([["Valuer", SIGNERS["V06"]], ["Qualification", "Registered real estate valuer"], ["Registration number", registration("V06")], ["Signature", f"Signed by {SIGNERS["V06"]}"]], [150, 300]),
    ]
    write(name, "Apartment valuation report (synthetic)", story)


def not_a_valuation():
    story = [
        Paragraph("Maintenance plan 2027", ParagraphStyle("t", parent=HEAD, fontSize=30, leading=38)), *p("Fictional residential compound, PLOT-0913. Issued on 3 November 2026."),
        Paragraph("Lifts and cooling", HEAD), *p("Both lifts are inspected every three months. The cooling units are cleaned in March and in September, before and after the hot season.", "The yearly budget for this work is QAR 180,000."),
        Paragraph("Garden and pool", HEAD), *p("The pool water is tested each week. Palm trees are trimmed once a year."), PageBreak(),
        Paragraph("Calendar", HEAD), grid([["Month", "Work", "Budget, QAR"], ["March", "Cooling units", "45,000"], ["June", "Lifts", "60,000"], ["September", "Cooling units", "45,000"], ["November", "Painting", "30,000"]], [120, 200, 120], header=True),
    ]
    write("Maintenance-plan-2027.pdf", "Maintenance plan (synthetic)", story)


def umm_salal_land(name, firm):
    # For a revaluation request of LN-1030, instructed on the day of the demo. 3,450 x 1,700 sqm is 5,865,000, which
    # brings the loan of 4,350,000 to 74.2%, so the property leaves the Revaluation list once the Head approves it.
    # Planted: one comparable is 13 months old (CK-19, medium).
    story = [
        Paragraph("Land valuation report", ParagraphStyle("t", parent=HEAD, fontSize=30, leading=38)), Spacer(1, 12),
        grid([["Client", "The Bank"], ["Prepared by", FIRMS[firm]], ["Valuation date", "1 December 2026"], ["Report date", "1 December 2026"], ["Plot number", "PLOT-1030"], ["Market value", "QAR 5,865,000"]], [150, 300]),
        Spacer(1, 20), *p("This document was written for a software demonstration. The property, the firm, the people and all figures are fictional."), PageBreak(),
        Paragraph("Instruction", HEAD), *p("We were instructed by the Bank on 1 December 2026. The Bank is our client and the only intended user of this report.", "The valuation is required for secured lending."),
        Paragraph("Basis of value", SUB), *p("The property is valued on the basis of Market Value, in Qatari Riyals."),
        Paragraph("The land", HEAD), *p("The property is a plot of vacant land located in Umm Salal. It is level, regular in shape and has a surfaced road on one side.", "The land was inspected on 1 December 2026 during a full inspection. It is in good condition and free of buildings.", "The land area is 1,700 sqm according to the title deed. The tenure is freehold."),
        PageBreak(),
        Paragraph("Comparable sales", HEAD),
        grid([["Ref.", "Sale date", "Size, sqm", "Rate per sqm", "Adjustment", "Adjusted rate"], ["TX-01211", "22 Oct 2025", "1,650", "3,300", "+4%", "3,432"], ["TX-01212", "14 Apr 2026", "1,820", "3,380", "+2%", "3,448"], ["TX-01213", "9 Sep 2026", "1,710", "3,500", "-1%", "3,465"]], [70, 80, 70, 80, 75, 85], header=True),
        Spacer(1, 14), *p("The first sale is the oldest and has the least weight. The third is on the same road as the property and has the most."), PageBreak(),
        Paragraph("Valuation", HEAD), *p("We used the comparison method. We adopt a rate of QAR 3,450 per sqm of land.", "In our opinion the market value of the property is QAR 5,865,000 (Qatari Riyals five million eight hundred sixty-five thousand)."),
        Paragraph("Assumptions", SUB), *p("The figure is subject to the usual assumptions: good title, no contamination and no unpaid charges.", "No special assumptions have been made."),
        Paragraph("Independence", SUB), *p("We are independent of the borrower and the owner, and have no conflict of interest."),
        Paragraph("Signature", HEAD), grid([["Valuer", SIGNERS[firm]], ["Qualification", "Registered real estate valuer"], ["Registration number", registration(firm)], ["Signature", f"Signed by {SIGNERS[firm]}"]], [150, 300]),
    ]
    write(name, "Land valuation report (synthetic)", story)


def valuer_document(name, title, rows, text):
    # For the Add valuer screen (T47). It has the look of no real authority.
    story = [
        Paragraph("SAMPLE, NOT A REAL DOCUMENT", ParagraphStyle("s", parent=SUB, textColor=colors.HexColor("#A61B12"))),
        Paragraph(title, ParagraphStyle("t", parent=HEAD, fontSize=30, leading=38)), Spacer(1, 12), grid(rows, [170, 280]), Spacer(1, 20), *p(text, "This document was written for a software demonstration. The firm, the person and the numbers are fictional."),
    ]
    write(name, f"{title} (synthetic)", story)


if __name__ == "__main__":
    other_layout()
    matched_land("Al-Wakra-land-valuation.pdf", "39,900,000", "thirty-nine million nine hundred thousand", "27 November 2026")
    matched_land("Al-Wakra-land-valuation-corrected.pdf", "39,000,000", "thirty-nine million", "30 November 2026")
    as102("Pearl-apartment-valuation.pdf", "2,450,000", "two million four hundred fifty thousand", "1 December 2026")
    as102("Pearl-apartment-valuation-corrected.pdf", "2,340,000", "two million three hundred forty thousand", "1 December 2026")
    umm_salal_land("Umm-Salal-land-valuation-Qimran.pdf", "V06")
    umm_salal_land("Umm-Salal-land-valuation-Lawzan.pdf", "V09")
    valuer_document("Lawzan-valuation-licence.pdf", "Valuation licence", [["Firm", FIRMS["V09"]], ["Registration number", registration("V09")], ["Valid until", "30 June 2027"], ["Valuer", SIGNERS["V09"]]], "The firm named above may carry out real estate valuations until the date shown.")
    valuer_document("Lawzan-qualification-certificate.pdf", "Qualification certificate", [["Name", SIGNERS["V09"]], ["Qualification", "Registered real estate valuer"], ["Firm", FIRMS["V09"]]], "The person named above has completed the training for real estate valuers.")
    not_a_valuation()
