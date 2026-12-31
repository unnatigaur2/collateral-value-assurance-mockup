// The Extracted data tab. R1's fields come from the Version 2 canvas, the others from the report facts.
import { DATA, fmt, type Report } from "./canvas.ts";
import { money } from "./calc.ts";
import { docOf, quoteOf } from "./docs.ts";
import { firmName } from "./names.ts";

export interface Field { group: string; name: string; value: string; q: string | null; page: number; quote: string; state: "v" | "u" | "n"; why?: string }

export function fieldsOf(r: Report): Field[] {
  if (r.own) return r.own.fields;
  if (r.id === "R1") return DATA.map(([group, name, value, q, page, quote, state]) => ({ group, name, value, q: q || null, page, quote, state }));
  const { facts: f, comps } = docOf(r.id);
  const found = (group: string, name: string, value: string, q: string, why?: string): Field => {
    const quote = quoteOf(r.id, q);
    if (!quote) return { group, name, value: "Not found", q: null, page: 0, quote: "", state: "n" };
    return { group, name, value, q, page: quote.page, quote: quote.text, state: "v", why };
  };
  const [approach = "", method = ""] = r.m.split(" / ");
  return [
    found("Property", "District", f.district, "district"),
    found("Property", "Property type", f.type, "ptype"),
    found("Property", "Plot no.", f.plot, "plot"),
    found("Property", f.basis === "unit" ? "Unit area" : "Plot area", `${money(f.area)} sqm (${f.basis})`, "area"),
    ...(f.bua ? [found("Property", "Built-up area", `${f.bua}.00 sqm (built-up)`, "bua", "Read by OCR: page 23 is a scan without a text layer.")] : []),
    found("Property", "Tenure", "Freehold", "tenure"),
    found("Property", "Permitted use", f.type.includes("commercial") ? "Commercial" : "Residential", "permitted"),
    found("Property", "Reinstatement value", "", "reinstatement"),
    found("Method", "Approach", approach, "method"),
    found("Method", "Method", method.replace(/^./, (c) => c.toUpperCase()), "method"),
    ...(comps.length ? [found("Method", "Comparables", `${comps.length} sales`, "comps")] : []),
    ...(f.kind === "income" ? [
      found("Income", "Gross rent", `QAR ${money(f.rent ?? 0)}`, "rent"),
      found("Income", "Occupancy", `${f.occupancy}%`, "occupancy"),
      found("Income", "Vacancy allowance", `${f.vacancy}%`, "vacancy"),
      found("Income", "Operating costs", `QAR ${money(f.costs ?? 0)}`, "costs"),
      found("Income", "Net operating income", `QAR ${money(f.noi ?? 0)}`, "noi"),
      found("Income", "Capitalisation yield", `${f.yield_pct}%`, "yield"),
    ] : []),
    ...(f.kind === "dcf" ? [
      found("DCF", "Discount rate", `${f.discount}%`, "discount"),
      found("DCF", "Exit yield", `${f.exit}%`, "exit"),
      found("DCF", "Holding period", `${f.years} years`, "holding"),
      found("DCF", "Terminal value share", quoteOf(r.id, "terminal")?.text.match(/[\d.]+%/)?.[0] ?? "", "terminal"),
    ] : []),
    found("Valuation", "Market value", `QAR ${money(f.value)}`, "value"),
    found("Valuation", "Value in words", fmt(f.value), "words"),
    ...(f.rate ? [found("Valuation", "Adopted rate", `QAR ${money(f.rate)} per sqm`, "rate")] : []),
    ...(f.restricted ? [
      found("Valuation", "Value under restricted marketing period (special assumption)", `QAR ${money(f.restricted.value)}`, "rvalue"),
      found("Valuation", "Restricted marketing period", `${f.restricted.days} days`, "rdays"),
    ] : []),
    found("Dates", "Instruction date", f.instructed, "idate"),
    found("Dates", "Inspection date", f.inspected, "inspection"),
    found("Dates", "Valuation date", f.valued, "vdate"),
    found("Dates", "Report date", f.reported, f.reported === f.valued ? "vdate" : "rdate"),
    found("Valuer", "Firm", firmName(f.firm), "firm"),
    found("Valuer", "Independence statement", "Stated", "independence"),
    found("Engagement", "Purpose", "Secured lending", "purpose"),
    found("Engagement", "Basis of value", "Market Value", "basis"),
  ];
}
