"""Makes the synthetic valuation reports R1 to R8 for the mockup viewer.

For each report: the PDF, one image per page, and the quoted passages with their
place on the page. A passage is marked in the text below as [[id|quoted words]].
Needs reportlab, Pillow and Poppler. Run in mockup/: python report/make_reports.py
"""

import io
import json
import re
import shutil
import subprocess
import tempfile
from concurrent.futures import ProcessPoolExecutor
from decimal import Decimal
from pathlib import Path
from xml.etree import ElementTree

from facts import FIRMS, REPORTS, SIGNERS, registration
from PIL import Image
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.utils import ImageReader
from reportlab.pdfgen.canvas import Canvas
from reportlab.platypus import Frame, KeepInFrame, Paragraph, Spacer, Table, TableStyle

ROOT = Path(__file__).resolve().parents[1]
# Git for Windows has an older pdftotext, so take the one next to pdftoppm.
POPPLER = Path(shutil.which("pdftoppm") or "").parent
W, H = A4
MARGIN = 58
WIDTH = W - 2 * MARGIN
NAVY, GREY, LINE = colors.HexColor("#22304A"), colors.HexColor("#5B6470"), colors.HexColor("#C4CAD3")
MARK = re.compile(r"\[\[(\w+)\|(.+?)\]\]")
TAG = re.compile(r"</?b>")

BODY = ParagraphStyle("body", fontName="Times-Roman", fontSize=13.5, leading=20, spaceAfter=10, textColor=colors.HexColor("#1B1B1A"))
HEAD = ParagraphStyle("head", fontName="Helvetica-Bold", fontSize=21, leading=26, spaceAfter=16, textColor=NAVY)
SUB = ParagraphStyle("sub", fontName="Helvetica-Bold", fontSize=13, leading=18, spaceBefore=8, spaceAfter=6, textColor=NAVY)
CELL = ParagraphStyle("cell", parent=BODY, fontSize=11.5, leading=15, spaceAfter=0)
CELLB = ParagraphStyle("cellb", parent=CELL, fontName="Times-Bold")
BIG = ParagraphStyle("big", parent=BODY, fontSize=17, leading=27, spaceBefore=14, spaceAfter=18)
COVER = ParagraphStyle("cover", parent=HEAD, fontSize=34, leading=40, spaceAfter=10)
NOTE = ParagraphStyle("note", parent=BODY, fontSize=11, leading=15, textColor=GREY)
MID = ParagraphStyle("mid", parent=NOTE, alignment=TA_CENTER)
LI = ParagraphStyle("li", parent=BODY, leftIndent=16, spaceAfter=5)
SIGN = ParagraphStyle("sign", parent=BODY, fontName="Times-Italic", fontSize=26, leading=34, textColor=NAVY)
WHITE = ParagraphStyle("white", parent=BODY, textColor=colors.white)
KV = [170, WIDTH - 170]


class Page:
    """One page: its title, its content and the passages quoted from it."""

    def __init__(self, title):
        self.title, self.story, self.quotes, self.scan = title, [], {}, False

    def text(self, raw, style=BODY, bullet=None):
        for m in MARK.finditer(raw):
            start, end = raw.rfind(". ", 0, m.start()), raw.find(". ", m.end())
            before = TAG.sub("", raw[start + 2 if start >= 0 else 0 : m.start()])
            after = raw[m.end() : end + 1 if end >= 0 else len(raw)]
            self.quotes[m[1]] = {"text": m[2], "before": MARK.sub(r"\2", before), "after": MARK.sub(r"\2", after)}
        self.story.append(Paragraph(MARK.sub(r"\2", raw), style, bulletText=bullet))
        return self

    def sub(self, text):
        return self.text(text, SUB)

    def bullets(self, *items):
        for i in items:
            self.text(i, LI, "•")
        return self

    def table(self, rows, widths=None, header=False):
        widths = widths or KV
        cells = [[Paragraph(str(c), CELLB if (header and i == 0) or (not header and j == 0) else CELL) for j, c in enumerate(r)] for i, r in enumerate(rows)]
        style = [("LINEBELOW", (0, 0), (-1, -1), 0.6, LINE), ("VALIGN", (0, 0), (-1, -1), "TOP"), ("TOPPADDING", (0, 0), (-1, -1), 6), ("BOTTOMPADDING", (0, 0), (-1, -1), 7), ("LEFTPADDING", (0, 0), (-1, -1), 4)]
        if header:
            style.append(("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#EDF0F4")))
        self.story += [Table(cells, colWidths=widths, style=TableStyle(style), hAlign="LEFT"), Spacer(1, 14)]
        return self

    def picture(self, label, height=180):
        box = Table([[Paragraph(f"{label}<br/>Placeholder image, synthetic report", MID)]], colWidths=[WIDTH], rowHeights=[height])
        box.setStyle(TableStyle([("BOX", (0, 0), (-1, -1), 0.8, LINE), ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#F0F2F5")), ("VALIGN", (0, 0), (-1, -1), "MIDDLE")]))
        self.story += [box, Spacer(1, 14)]
        return self

    def gap(self, height):
        self.story.append(Spacer(1, height))
        return self


def qar(n):
    return f"QAR {n:,}"


def adjusted(comp):
    return Decimal(comp[3]) * (100 + comp[4]) / 100


def build(rid, f):
    """The pages of one report."""
    firm, noun, district = FIRMS[f['firm']], f["noun"], f["district"]
    title_type = f["type"].split(" (")[0]
    income = f["kind"] != "comparison"
    approach, method = ("Income", {"income": "investment capitalisation", "dcf": "DCF"}[f["kind"]]) if income else ("Market", "comparison")
    area_name = "floor area" if f["basis"] == "unit" else "plot area"
    ref = f"VR-2026-0{rid[1]}01"
    pages = []

    def page(title):
        pages.append(Page(title))
        return pages[-1]

    page("Cover").gap(150).text("Valuation report", COVER).text(f"{title_type}, {district}", ParagraphStyle("c2", parent=HEAD, fontSize=19)).gap(30).table(
        [("Valuation date", f["valued"]), ("Report date", f["reported"]), ("Client", "The Bank"), ("Valuer firm", firm), ("Report reference", ref)]
    ).gap(60).text("This is a synthetic report made for a software demonstration. The property, the firm, the people and all figures are fictional.", NOTE)
    pages[0].quotes["vdate"] = {"text": f["valued"], "before": "Valuation date ", "after": ""}
    pages[0].quotes["rdate"] = {"text": f["reported"], "before": "Report date ", "after": ""}
    if f["valued"] == f["reported"]:
        pages[0].quotes.pop("rdate")

    p = page("Instruction and scope").text(f"This report has been [[firm|prepared by {firm}]].")
    p.text(f"We were [[idate|instructed by the Bank on {f['instructed']}]] to value the property described in section 6. The Bank is our client and the only intended user of this report.")
    p.sub("Purpose").text("The valuation is required for [[purpose|secured lending]]. It should not be used for any other purpose.")
    p.sub("Scope of work").bullets("Inspection of the property.", "Review of the title information supplied by the Bank.", "Research into market evidence for the district.", "A written report giving our opinion of Market Value.")
    if "restricted" in f:
        p.text(f"The Bank also asked for a value on the special assumption of a restricted marketing period of {f['restricted']['days']} days.")

    page("Summary").text("This summary should be read together with the full report.").table(
        [("Property", title_type), ("District", f"{district}"), ("Interest", "Freehold"), (area_name.capitalize(), f"{f['area']:,} sq m"), ("Approach", f"{approach} approach"), ("Method", method[0].upper() + method[1:]), ("Valuation date", f["valued"]), ("Market Value", qar(f["value"])), ("Currency", "Qatari Riyals (QAR)")]
    )
    page("Basis of value").text("The property is valued on the [[basis|basis of Market Value]].").text(
        "By this we mean the amount for which the property should change hands on the valuation date between a willing buyer and a willing seller, each acting independently, with knowledge and without pressure, after proper marketing."
    ).sub("Costs and taxes").text("No allowance is made for the costs of sale or for any tax that may arise on a sale.")
    page("Inspection and sources").text(f"The property was [[inspection|inspected on {f['inspected']}]]. The inspection covered the whole property, internally and externally where there are buildings.").sub("Sources of information").bullets(
        "Title information and site plan supplied by the Bank.", "Measurements taken on site during the inspection.", "Published weekly sales bulletins for the district.", "Our own records of the property and the district."
    ).text("We have relied on this information and found no reason to doubt it.")
    page("Property and location").text(f"The property is [[ptype|{f['type_text']}]] [[district|situated in {district}]]. It stands in an established part of the district.").text(
        "Schools, shops and clinics are a short drive away, and the main road network is easy to reach."
    ).sub("Access and services").text("The property has direct access from a surfaced public road. Mains services are available. We have not tested them.").picture("Location map")
    page("Plot identification").text(f"The property is registered as [[plot|Plot No. {f['plot']}]]. The boundaries seen on site agree with the site plan supplied by the Bank.").text(f["site"]).picture("Site plan", 290)
    page("Tenure and permitted use").text("The property is [[tenure|held freehold]]. We have seen no evidence of rights or burdens that would affect its value.").sub("Permitted use").text(
        f"Planning information supplied with the title allows the property to be [[permitted|{f['permitted']}]]. The present use complies with this."
    ).sub("Title").text("We have not investigated the title in detail. The Bank's legal adviser should confirm the ownership and that no charges are registered against the property.")

    p = page("Areas and condition" if income else "Areas").text(f"The property has a total [[area|{area_name} of {f['area']:,} sq m]]. This figure is taken from the title information and agrees with our check measurement on site.")
    if not income:
        p.text(f"Sales of this type of property in the district are compared on the {area_name}, so the {area_name} is used in the valuation.")
        p = page("Description")
    for t in f["description"]:
        p.text(t)
    p = p.sub("Condition") if income else page("Condition")
    p.text(f["condition"]).text("Our inspection was not a building survey. We have not inspected covered or inaccessible parts.").picture("Photograph taken at the inspection")
    page("Market commentary").text(f"[[market|{f['market']}]].").text(f"The number of sales and lettings in {district} is similar to the year before. Properties in good condition continue to attract several interested parties.")
    p = page("Approach and method").text(f"We have used [[method|the {approach.lower()} approach and the {method} method]].")
    if income:
        p.text("Buyers of this type of property look mainly at the income it produces, so an income method is the most suitable one.").text("The market and cost approaches were considered but not used, because there are few sales of similar properties to compare.")
    else:
        p.text(f"There are enough sales of similar properties in {district} to compare this {noun} with.").sub("Steps").bullets(f"Select sales of similar properties in {district}.", f"Express each sale as a rate per sq m of {area_name}.", "Adjust each rate for differences from the property.", "Adopt a rate from the adjusted range and apply it to the area.")

    {"comparison": comparison_pages, "income": income_pages, "dcf": dcf_pages}[f["kind"]](page, f, area_name)

    page("Value").text("We have considered the location, the condition and the size of the property, together with the market evidence in this report.").text(f"Accordingly, [[value|the Market Value is {qar(f['value'])}]].", BIG).text(
        f"This is our opinion at the valuation date, {f['valued']}, for the freehold interest. It is subject to the assumptions stated in this report."
    )
    page("Suitability for lending").text("In our view the property is suitable as security for a loan, subject to the Bank's own lending criteria.").sub("Points for the Bank to note").bullets(
        "The property has no unusual features that would limit the number of buyers.", "Regular maintenance will be needed to protect its value.", "The value should be reviewed if market conditions change.")
    page("Value in words").text("For the avoidance of doubt, our opinion of the Market Value of the property is written in words below.").text(f"[[words|{f['words']} Qatari Riyals]]", BIG).text("The value is given in Qatari Riyals. No other currency has been used in this report.")
    if "restricted" in f:
        r = f["restricted"]
        page("Restricted marketing period").text("The Bank asked for a second figure on a special assumption.").text(
            f"On the special assumption of [[rdays|a restricted marketing period of {r['days']} days]], our opinion of value is [[rvalue|{qar(r['value'])}]].").text(
            "This figure is not the Market Value. It reflects the smaller number of buyers likely to come forward in a short period.")
    p = page("Assumptions").text("The valuation relies on the assumptions below. If any of them proves to be wrong, the value should be reviewed.").bullets(
        "The information supplied by the Bank is complete and correct.", "The title is good and free from charges.", "All permits needed for the property have been granted.", "There is no contamination in the ground.").sub("Special assumptions")
    p.text(f"One special assumption has been made, at the Bank's request: a restricted marketing period of {f['restricted']['days']} days. It applies only to the figure in section 19." if "restricted" in f else "[[special|No special assumptions have been made]].")
    if "hidden_text" in f:
        p.text(f"[[hidden|{f['hidden_text']}]]", WHITE)
    if not f.get("no_independence"):
        p = page("Independence").text(f"{firm} is [[independence|independent of the Bank, the borrower and the owner]] of the property. We have no financial interest in the property or in the loan, and we know of no conflict of interest.")
        if "involvement" in f:
            p.sub("Previous involvement").text(f["involvement"] + " The work was carried out for the Bank and does not affect our independence.")
        p.sub("Fee").text("Our fee is fixed and does not depend on the value reported.")
    page("Valuer and signature").text(f"The valuation was carried out by the valuer named below, who has the skills and local knowledge needed for this work. The valuer's [[registration|registration number is {registration(f['firm'])}]].").table(
        [("Valuer", SIGNERS[f['firm']]), ("Qualification", "Registered real estate valuer"), ("Firm", firm), ("Report date", f["reported"])]).gap(26).text(SIGNERS[f['firm']], SIGN).text(f"Signed for {firm} on {f['reported']}", NOTE)
    page("Appendix A: Photographs").picture("Street view").picture("Main view of the property").picture("Rear of the property")
    if f["kind"] == "comparison":
        page("Appendix B: Plans").picture("Plan supplied by the Bank", 330)
        page("Appendix C: Documents seen").table([("Document", "Supplied by", "Date"), *[(d, "The Bank", f["instructed"]) for d in ("Instruction letter", "Title information", "Site plan")], ("Inspection notes", firm, f["inspected"])], [200, 140, 139], header=True).text("End of report", NOTE)
    if "bua" in f:
        p = page("Appendix B: Area schedule").text("Area schedule supplied by the owner").gap(10).text(f"The [[bua|total built-up area is {f['bua']} sq m]].", BIG).text("This page is a scan. It has no text layer.", NOTE)
        p.scan = True
        page("Appendix C: Title deed").scan = "arabic"
    return pages, ref


def comparison_pages(page, f, area_name):
    comps = f["comps"]
    dates = [c[1] for c in comps]
    page("Comparables").text(f"The three sales below are all in {f['district']}. They were registered [[comps|between {dates[0]} and {dates[-1]}]]. Rates are in QAR per sq m of {area_name}.").table(
        [("No.", "Reference", "Date", "Area, sq m", "Price, QAR", "Rate"), *[(i, c[0], c[1], f"{c[2]:,}", f"{c[2] * c[3]:,}", f"{c[3]:,}.00") for i, c in enumerate(comps, 1)]], [34, 78, 92, 72, 104, 99], header=True
    ).table([("No.", "Rate", "Adjustment", "Adjusted rate"), *[(i, f"{c[3]:,}.00", f"{c[4]:+d}%" if c[4] else "None", f"{adjusted(c):,.2f}") for i, c in enumerate(comps, 1)]], [60, 130, 130, 159], header=True)
    low, high = min(map(adjusted, comps)), max(map(adjusted, comps))
    assert low <= f["rate"] <= high
    notes = page("Calculation").sub("Reasons for the adjustments")
    for i, c in enumerate(comps, 1):
        notes.text(f"<b>Comparable {i}.</b> {'[[comp3|Reference ' + c[0] + ']]. ' if i == 3 else ''}{c[5]}", LI)
    notes.sub("Adopted rate").text(f"The adjusted rates run from QAR {low:,.2f} to QAR {high:,.2f}. We give the three sales equal weight.")
    notes.text(f"On this evidence, [[rate|we have adopted a rate of {qar(f['rate'])} per sq m]].", BIG).table([("Adopted rate", f"{qar(f['rate'])} per sq m"), (area_name.capitalize(), f"{f['area']:,} sq m"), ("Value, rounded" if f["rate"] * f["area"] % 1000 else "Value", qar(f["value"]))])


def income_pages(page, f, _):
    vacancy = f["rent"] * f["vacancy"] // 100
    assert f["rent"] - vacancy - f["costs"] == f["noi"]
    rows = [("Gross rent", f"{f['rent']:,}"), *([(f"Vacancy allowance, {f['vacancy']}%", f"-{vacancy:,}")] if vacancy else []), ("Operating costs", f"-{f['costs']:,}"), ("Net operating income", f"{f['noi']:,}")]
    p = page("Income")
    for key, row in (("rent", rows[0]), ("costs", rows[-2]), *([("vacancy", rows[1])] if vacancy else [])):
        p.quotes[key] = {"text": " ".join(row), "before": "", "after": ""}
    p.text(f"At the valuation date, [[occupancy|{f['occupancy']}% of the floor area is let]]. The gross rent is the rent of the whole building in QAR per annum.").table(rows).text(f"Net operating income: [[noi|{qar(f['noi'])} per annum]]", BIG)
    page("Yield").text(f"We have adopted [[yield|a capitalisation yield of {f['yield_pct']}%]].", BIG).text("The yield reflects the location, the quality of the tenants and the length of the leases.")
    page("Evidence for the yield").text("We spoke to investors and agents who are active in the district. They expect yields of between 7.50% and 8.50% for similar properties.").text("The adopted yield is in the middle of this range.")
    p = page("Calculation").text("The net operating income is divided by the yield.").table([("Net operating income", f"{f['noi']:,}"), ("Yield", f"{f['yield_pct']}%"), ("Value", qar(f["value"]))])
    if f.get("hidden_assumption"):
        p.text("The rent is taken for the whole building, which is [[assumed|assumed fully let]].")


def dcf_pages(page, f, _):
    r, n = float(f["discount"]) / 100, f["years"]
    income = f["noi"] * (1 - (1 + r) ** -n) / r
    terminal = f["noi"] / (float(f["exit"]) / 100) * (1 + r) ** -n
    assert round((income + terminal) / 100_000) * 100_000 == f["value"]
    share = f"{terminal / (income + terminal) * 100:.1f}"
    page("Cash flow inputs").text(f"The net operating income is [[noi|{qar(f['noi'])} per annum]] and is held level over the period.").bullets(
        f"The [[discount|discount rate is {f['discount']}%]].", f"The [[exit|exit yield is {f['exit']}%]].", f"The [[holding|holding period is {n} years]].")
    page("Cash flow result").table([("Present value of the income", qar(round(income))), ("Present value of the terminal value", qar(round(terminal))), ("Total", qar(round(income + terminal))), ("Rounded", qar(f["value"]))]).text(f"The [[terminal|terminal value is {share}% of the total]].")
    page("Evidence for the inputs").text("We spoke to investors and agents who are active in the district. The discount rate and the exit yield are both within the range they expect for similar buildings.")
    page("Calculation").text("The yearly income and the terminal value are discounted to the valuation date and added together. The result is rounded to the nearest QAR 100,000.").table([("Total, before rounding", qar(round(income + terminal))), ("Value", qar(f["value"]))])


def draw_page(canvas, page, n, total, ref):
    canvas.setFont("Helvetica", 9)
    canvas.setFillColor(GREY)
    story = page.story
    if n > 1:
        canvas.drawString(MARGIN, H - 38, f"Valuation report {ref}")
        canvas.setStrokeColor(LINE)
        canvas.line(MARGIN, H - 46, W - MARGIN, H - 46)
        story = [Paragraph(page.title if page.title.startswith("Appendix") else f"{n}. {page.title}", HEAD), *story]
    canvas.drawString(MARGIN, 32, "Synthetic demo report. Fictional property, firm and people.")
    canvas.drawRightString(W - MARGIN, 32, f"Page {n} of {total}")
    frame = Frame(MARGIN, 50, WIDTH, H - 112, leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)
    frame.addFromList([KeepInFrame(0, 0, story, mode="error")], canvas)
    canvas.showPage()


def poppler(tool, *args):
    return subprocess.run([str(POPPLER / tool), *map(str, args)], check=True, capture_output=True).stdout


def write_pdf(path, pages, ref, only=None):
    canvas = Canvas(str(path), pagesize=A4, invariant=1)
    canvas.setTitle(f"Valuation report {ref} (synthetic)")
    for n, page in enumerate(pages, 1):
        if only and n != only:
            continue
        if page.scan and not only:
            canvas.drawImage(ImageReader(scan(pages, n, ref)), 0, 0, W, H)
            canvas.showPage()
        else:
            draw_page(canvas, page, n, len(pages), ref)
    canvas.save()


def scan(pages, n, ref):
    """The page as a grey image without a text layer."""
    if pages[n - 1].scan == "arabic":
        return arabic_deed()
    with tempfile.TemporaryDirectory() as folder:
        pdf = Path(folder) / "page.pdf"
        write_pdf(pdf, pages, ref, only=n)
        image = Image.open(io.BytesIO(poppler("pdftoppm", "-r", "150", "-gray", "-png", pdf))).convert("L")
    return Image.blend(image, Image.effect_noise(image.size, 60), 0.12)


def arabic_deed():
    """An Arabic page as an image. arabic-deed.png is a browser picture of arabic-deed.html."""
    image = Image.open(ROOT / "report" / "arabic-deed.png").convert("L")
    return Image.blend(image, Image.effect_noise(image.size, 60), 0.12)


def clean(word):
    return re.sub(r"[^\w]", "", word.lower())


def words_of(pdf):
    """Every word of each page with its box, read back from the finished file."""
    ns = "{http://www.w3.org/1999/xhtml}"
    root = ElementTree.fromstring(poppler("pdftotext", "-bbox", pdf, "-").decode("utf-8"))
    return [[(clean(w.text or ""), *(float(w.get(k)) for k in ("xMin", "yMin", "xMax", "yMax"))) for w in p.iter(f"{ns}word") if clean(w.text or "")] for p in root.iter(f"{ns}page")]


def locate(words, quote):
    """Boxes of the first exact run of words, one per line, in percent of the page (D-17)."""
    want = [c for c in map(clean, quote.split()) if c]
    for i in range(len(words) - len(want) + 1):
        run = words[i : i + len(want)]
        if [w[0] for w in run] == want:
            lines = {}
            for _, x1, y1, x2, y2 in run:
                b = lines.setdefault(round(y1), [x1, y1, x2, y2])
                b[2], b[3] = max(b[2], x2), max(b[3], y2)
            return [[round(v, 2) for v in (b[0] / W * 100, b[1] / H * 100, (b[2] - b[0]) / W * 100, (b[3] - b[1]) / H * 100)] for b in lines.values()]
    return None


def make(rid):
    f = REPORTS[rid]
    pages, ref = build(rid, f)
    pdf = ROOT / "report" / "pdf" / f"{rid}-valuation-report.pdf"
    write_pdf(pdf, pages, ref)
    words, quotes = words_of(pdf), {}
    for n, page in enumerate(pages, 1):
        found = words[n - 1]
        if page.scan:
            assert not found, "a scanned page must have no text layer"
        if page.scan is True:  # The viewer needs the places OCR would find.
            with tempfile.TemporaryDirectory() as folder:
                write_pdf(Path(folder) / "p.pdf", pages, ref, only=n)
                found = words_of(Path(folder) / "p.pdf")[0]
        for key, q in page.quotes.items():
            boxes = locate(found, q["text"])
            assert boxes, f"{rid} page {n}: quote not found: {q['text']}"
            quotes[key] = {"page": n, **q, "boxes": boxes}
    images = ROOT / "public" / "reports" / rid
    shutil.rmtree(images, ignore_errors=True)
    images.mkdir(parents=True)
    poppler("pdftoppm", "-r", "150", "-png", pdf, images / "p")
    for n, image in enumerate(sorted(images.glob("p-*.png")), 1):
        Image.open(image).convert("RGB").save(images / f"{n}.webp", quality=82)
        image.unlink()
    facts = {k: v for k, v in f.items() if k in ("kind", "type", "district", "firm", "basis", "area", "rate", "value", "words", "instructed", "inspected", "valued", "reported", "plot", "rent", "vacancy", "occupancy", "costs", "noi", "yield_pct", "restricted", "bua", "discount", "exit", "years")}
    comps = [{"ref": c[0], "date": c[1], "area": c[2], "rate": c[3], "change": c[4], "adjusted": float(adjusted(c))} for c in f.get("comps", [])]
    return rid, {"titles": [p.title for p in pages], "size": pdf.stat().st_size, "facts": facts, "comps": comps, "quotes": quotes}


def main():
    (ROOT / "report" / "pdf").mkdir(parents=True, exist_ok=True)
    with ProcessPoolExecutor() as pool:
        done = dict(pool.map(make, REPORTS))
    # R1's permitted use is the mockup's unverified field: this quote must not be on page 8.
    assert locate(words_of(ROOT / "report" / "pdf" / "R1-valuation-report.pdf")[7], "residential use only") is None
    (ROOT / "data" / "reports.json").write_text(json.dumps(done, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    for rid, d in done.items():
        print(rid, len(d["titles"]), "pages", d["size"] // 1024, "KB", {k: q["page"] for k, q in d["quotes"].items()})


if __name__ == "__main__":
    main()
