// Runs the checks of CVA-SPEC.md §12 on an uploaded report. What cannot be checked is listed with its reason, never passed.
import { equationOf, daysBetween, money, signed } from "./calc.ts";
import { FIRM, NA, firmName, fmt, type Finding, type Flow, type GapData, type Report, type Severity } from "./canvas.ts";
import { DOCS, type Comp, type Facts } from "./docs.ts";
import type { Extract, FoundComp, Method } from "./extract.ts";
import type { Field } from "./fields.ts";
import { isExpired } from "./firms.ts";
import { BENCH, DUAL_THRESHOLD, EXPOSURE, HISTORY, INDEX_SINCE_PREVIOUS, MAX_SAME_FIRM, changePct, medianOf, sameFirmRun, salesOf, type Benchmark, type Valuation } from "./insight.ts";
import { numberFromWords } from "./words.ts";

/** What the browser tab keeps of an uploaded report. The findings are worked out from it again after a refresh. */
export interface Upload { id: string; file: string; size: number; x: Extract; title?: string; /** The valuer's assignment it was sent for. */ assignment?: string; /** The valuer's firm, when a valuer sent it. */ firm?: string; /** The loan, when it was sent for a revaluation request. */ loan?: string }

export const TODAY = "1 Dec 2026"; // FR-2-6, demo date
const SAMPLES = ["R1", "R2", "R3", "R4", "R5", "R6", "R7", "R8"];
const METHOD: Record<Method, string> = { comparison: "Market / comparison", income: "Income / investment capitalisation", dcf: "Income / DCF", residual: "Income / residual", profits: "Income / profits", drc: "Cost / depreciated replacement cost", other: "Other / not recognised" };

const NAMES: Record<string, string> = {
  "CK-01": "Client and intended user", "CK-02": "Purpose of the valuation", "CK-03": "Basis of value", "CK-04": "Valuation date", "CK-05": "Inspection date and type", "CK-06": "Inspection within 90 days", "CK-07": "Report within 30 days of the valuation date", "CK-08": "Age of the report",
  "CK-09": "Valuer name, qualification and registration", "CK-10": "Firm on the panel", "CK-11": "Valuer registration valid", "CK-12": "Independence statement", "CK-13": "Plot number", "CK-14": "Tenure", "CK-15": "Areas with their source", "CK-16": "Condition", "CK-17": "Method suits the property type", "CK-18": "Three or more comparables", "CK-19": "Age of the comparables",
  "CK-20": "Adjustments explained", "CK-21": "Assumptions listed", "CK-22": "Special assumptions disclosed", "CK-23": "District trend addressed", "CK-24": "Value in words and figures", "CK-25": "Currency", "CK-26": "Signature", "CK-27": "Material uncertainty statement", "CK-28": "DCF inputs", "CK-29": "Residual inputs", "CK-30": "Profits inputs", "CK-31": "Replacement cost inputs", "CK-34": "Method recognised",
  "RC-01": "Rate × area", "RC-02": "Adjusted rates", "RC-03": "Adopted rate within its evidence", "RC-04": "Vacancy in the net operating income", "RC-05": "NOI ÷ yield",
  "BM-01": "Rate against the median", "BM-02": "Comparables in the bulletins", "BM-03": "Choice of comparables", "BM-04": "Market movement since the comparables", "VR-01": "Previous valuation", "VR-02": "Second valuation", "GV-01": "Rotation", "GV-03": "Dual valuation",
};
const AI = ["CK-17", "CK-20", "CK-22", "CK-23", "CK-27"];
const INPUTS: Partial<Record<Method, [rule: string, inputs: [name: string, quote: string][]]>> = {
  dcf: ["CK-28", [["discount rate", "discount"], ["exit yield", "exit"], ["holding period", "holding"], ["terminal value share", "terminal"]]],
  residual: ["CK-29", [["gross development value", "gdv"], ["construction costs", "construction"], ["finance costs", "finance"], ["developer’s profit", "profit"]]],
  profits: ["CK-30", [["trading figures", "trading"], ["operating profit", "operating"]]],
  drc: ["CK-31", [["replacement cost", "replacement"], ["depreciation or obsolescence", "depreciation"]]],
};
const WITH_FEED = ["Vacant land", "Villa (residence)", "Apartment (residential unit)"]; // FR-4-0

const monthsBefore = (date: string, months: number): number => { const d = new Date(`${date} UTC`); d.setUTCMonth(d.getUTCMonth() - months); return d.getTime(); };
const olderThan = (date: string, months: number, at: string): boolean => Date.parse(`${date} UTC`) < monthsBefore(at, months);
const quarter = (date: string | number): string => { const d = new Date(typeof date === "number" ? date : `${date} UTC`); return `${d.getUTCFullYear()}-${Math.floor(d.getUTCMonth() / 3)}`; };
const meanDate = (dates: string[]): number => dates.reduce((sum, d) => sum + Date.parse(`${d} UTC`), 0) / dates.length;
const list = (names: string[]): string => names.join(", ").replace(/, ([^,]*)$/, " and $1");
const upper = (t: string): string => t.replace(/^./, (c) => c.toUpperCase());
/** The bar of a finding: this figure against its reference, the larger one first. */
const bar = (a: number, b: number, ka: string, kb: string, tip: string, vs: string, f = money): GapData => (a >= b ? [a, b, f(a), f(b), ka, kb, tip, vs] : [b, a, f(b), f(a), kb, ka, tip, vs]);

type FullComp = FoundComp & { date: string; area: number; rate: number };
const isFull = (c: FoundComp): c is FullComp => !!c.date && !!c.area && !!c.rate;

export interface Checked { report: Report; facts: Facts; comps: Comp[]; bench?: Benchmark; history: Valuation[]; exposure?: number; indexSince?: number }

export function check({ id, file, x, title, loan }: Upload): Checked {
  const { quotes: q, comps, scans, method } = x, f = x.facts;
  const findings: Finding[] = [], skipped: [string, string, string][] = [], passed: string[] = [];
  const bad = (sev: Severity, rule: string, title: string, text: string, more: Partial<Finding> = {}): void => { findings.push({ sev, rule, title, text, ...more }); };
  const skip = (rule: string, why: string): void => { skipped.push([rule, NAMES[rule] ?? "", why]); };
  const pass = (rule: string): void => { passed.push(rule); };
  const scanned = scans.length ? `page${scans.length > 1 ? "s" : ""} ${list(scans.map(String))} ${scans.length > 1 ? "are scans" : "is a scan"}, and this prototype has no OCR` : "";
  /** False, with the reason noted, when a value the rule needs was not found. */
  const have = (rule: string, needs: [name: string, value: unknown][]): boolean => {
    const missing = needs.filter(([, v]) => v === undefined || v === null).map(([name]) => name);
    if (missing.length) skip(rule, `Not checked — ${list(missing)} not found in the report${scanned && `. Note: ${scanned}`}`);
    return !missing.length;
  };
  /** A statement every report needs. On a report with scanned pages, "not found" proves nothing. */
  const present = (rule: string, sev: Severity, title: string, what: [name: string, quote: string][]): void => {
    const missing = what.filter(([, key]) => !q[key]).map(([name]) => name);
    if (!missing.length) pass(rule);
    else if (scanned) skip(rule, `Not checked — ${list(missing)} not found, but ${scanned}`);
    else { const own = what.map(([, key]) => key).find((key) => q[key]); bad(sev, rule, title, `${upper(list(missing))} could not be found in the text of the report.`, own ? { q: own } : {}); }
  };

  // Presence
  present("CK-01", "red", "Client or intended user not stated", [["the Bank as client", "client"], ["the intended user", "user"]]);
  present("CK-02", "amber", "Purpose not stated", [["the purpose of the valuation", "purpose"]]);
  if (q["purpose"] && !/lending|loan|mortgage|collateral|facility/i.test(q["purpose"].text)) { passed.pop(); bad("amber", "CK-02", "Purpose is not secured lending", "The report states another purpose.", { q: "purpose" }); }
  present("CK-03", "red", "Basis of value not stated", [["the basis of value", "basis"]]);
  present("CK-04", "red", "Valuation date not stated", [["the valuation date", "vdate"]]);
  present("CK-05", "red", "Inspection date or type not stated", [["the inspection date", "inspection"], ["the type of inspection", "itype"]]);
  present("CK-09", "red", "Valuer details incomplete", [["the qualification of the valuer", "qualification"], ["the registration number", "registration"]]);
  present("CK-12", "red", "Independence statement missing", [["an independence or conflict statement", "independence"]]);
  present("CK-13", "red", "Plot number not stated", [["a plot number", "plot"]]);
  present("CK-14", "amber", "Tenure not stated", [["the tenure", "tenure"]]);
  present("CK-15", "red", "Areas not stated with their source", [["the area", "area"], ["the source of the area", "source"]]);
  present("CK-16", "amber", "Condition not described", [["the condition of the property", "condition"]]);
  present("CK-21", "amber", "Assumptions not listed", [["a list of assumptions", "assumptions"]]);
  present("CK-25", "amber", "Currency not stated", [["the currency", "currency"]]);
  present("CK-26", "red", "Signature not found", [["a signature line", "signed"]]);

  // Dates
  const { valued, inspected, reported } = f;
  if (have("CK-06", [["inspection date", inspected], ["valuation date", valued]]) && valued && inspected) {
    const days = daysBetween(inspected, valued);
    if (days > 90) bad("red", "CK-06", "Inspection too long before valuation date", `The inspection took place ${days} days before the valuation date. The limit is 90 days.`, { q: "inspection", src: [["Inspection", inspected, "inspection"], ["Valuation date", valued, "vdate"]] });
    else pass("CK-06");
  }
  if (have("CK-07", [["valuation date", valued], ["report date", reported]]) && valued && reported) {
    const days = daysBetween(valued, reported);
    if (days > 30) bad("amber", "CK-07", "Report issued late", `The report is dated ${days} days after the valuation date. The limit is 30 days.`, { q: "rdate", src: [["Report date", reported, "rdate"], ["Valuation date", valued, "vdate"]] });
    else pass("CK-07");
  }
  if (have("CK-08", [["valuation date", valued]]) && valued) {
    const days = daysBetween(valued, TODAY);
    if (days > 180) bad("amber", "CK-08", "Valuation is out of date", `The valuation date is ${days} days before the demo date, ${TODAY}. The limit is 180 days.`, { q: "vdate" });
    else pass("CK-08");
  }

  // Panel register (simulated)
  const known = FIRM.some((row) => row[0] === f.firm);
  if (have("CK-10", [["valuer firm", f.firm], ["report date", reported]]) && f.firm && reported) {
    if (!known) skip("CK-10", "Not checked — the firm is not in the simulated panel register");
    else if (isExpired(f.firm)) bad("red", "CK-10", "Firm not on the panel at report date", "The firm’s panel status had expired by the report date.", { q: "firm", feed: "panel register", src: [["Valuer named in report", `Valuer ${f.firm}`, "firm"], ["Report date", reported, "rdate"]] });
    else pass("CK-10");
  }
  skip("CK-11", "Not checked — the simulated panel register holds firms, not single valuers");

  // Value in words
  if (have("CK-24", [["value in figures", f.value], ["value in words", f.words]]) && f.value !== undefined && f.words) {
    const words = numberFromWords(f.words) ?? 0;
    if (words !== f.value) bad("red", "CK-24", "Value in words differs from figures", `The value written in words is ${words < f.value ? "lower" : "higher"} than the value in figures.`, {
      q: "words", src: [["Value in words", fmt(words), "words"], ["Value in figures", fmt(f.value), "value"]], gap: bar(f.value, words, "In figures, QAR", "In words, QAR", fmt(Math.abs(f.value - words)), "QAR between figures and words", fmt),
    });
    else pass("CK-24");
  }

  // Method and recalculation
  const inputs = INPUTS[method];
  if (inputs) present(inputs[0], "amber", "Inputs of the method incomplete", inputs[1]);
  if (method === "other") bad("info", "CK-34", "Method not recognised", "The valuation method could not be recognised. Manual review.", q["method"] ? { q: "method" } : {});
  else pass("CK-34");
  const facts = { ...f, kind: method === "comparison" || method === "income" || method === "dcf" ? method : "other" } as Facts;
  const recalc = (rule: string, title: string, text: string): void => {
    const eq = equationOf(facts);
    if (!eq) return;
    if (eq.ok) { pass(rule); return; }
    const flow: Flow = eq.items.slice(0, 3).map((i) => [i.op, i.label, i.value, i.unit, i.quote]);
    bad("red", rule, title, text, { q: "value", flow, gap: bar(facts.value, eq.recalculated, "Stated, QAR", "Recalculated, QAR", eq.tip, "stated against recalculated"), src: [["Stated value", `QAR ${fmt(facts.value)}`, "value"], ...flow.slice(0, 2).map(([, label, value, , key]): [string, string, string] => [label, value, key ?? ""])] });
  };
  if (method === "comparison") {
    if (have("RC-01", [["adopted rate", f.rate], ["area", f.area], ["stated value", f.value]])) recalc("RC-01", "Stated value differs from rate × area", `The adopted rate times the ${f.basis} area does not give the stated value. The tolerance is 0.5%.`);
    if (!comps.length) for (const rule of ["CK-18", "CK-19", "RC-02", "RC-03"]) skip(rule, "Not checked — no table of comparables could be read");
    else {
      if (comps.length < 3) bad("red", "CK-18", "Fewer than three comparables", `The report quotes ${comps.length === 1 ? "one comparable" : "two comparables"}.`, { q: comps[0]?.quote }); else pass("CK-18");
      if (have("CK-19", [["valuation date", valued], ["date of every comparable", comps.every((c) => c.date) || undefined]]) && valued) {
        const dated = [...comps].sort((a, b) => Date.parse(a.date ?? "") - Date.parse(b.date ?? "")), oldest = dated[0]?.quote;
        const over = (months: number): number => dated.filter((c) => c.date && olderThan(c.date, months, valued)).length;
        const months = over(18) ? 18 : 12, n = over(months);
        if (n) bad(over(18) ? "red" : "amber", "CK-19", "Comparables are too old", `${n} of ${comps.length} comparables ${n === 1 ? "is" : "are"} more than ${months} months old at the valuation date.`, { q: oldest }); else pass("CK-19");
      }
      if (have("RC-02", [["rate, adjustment and adjusted rate of every comparable", comps.every((c) => c.rate && c.change !== undefined && c.adjusted) || undefined]])) {
        const off = comps.filter((c) => Math.abs((c.adjusted ?? 0) / ((c.rate ?? 0) * (1 + (c.change ?? 0) / 100)) - 1) > 0.005);
        const [c] = off;
        if (c) bad("amber", "RC-02", "Adjusted rate does not follow from its adjustment", `${off.length} of ${comps.length} adjusted rates differ. ${money(c.rate ?? 0)} adjusted by ${signed(c.change ?? 0, 0)} gives ${money((c.rate ?? 0) * (1 + (c.change ?? 0) / 100))}, and the report states ${money(c.adjusted ?? 0)}.`, { q: c.quote }); else pass("RC-02");
      }
      if (have("RC-03", [["adopted rate", f.rate], ["adjusted rate of every comparable", comps.every((c) => c.adjusted) || undefined]]) && f.rate) {
        const all = comps.map((c) => c.adjusted ?? 0), low = Math.min(...all), high = Math.max(...all);
        if (f.rate < low || f.rate > high) bad("amber", "RC-03", "Adopted rate is outside its evidence", `The adopted rate of ${money(f.rate)} is outside the adjusted range, ${money(low)} to ${money(high)}.`, { q: "rate" }); else pass("RC-03");
      }
    }
  }
  if (method === "income") {
    if (have("RC-04", [["occupancy", f.occupancy]])) {
      if ((f.occupancy ?? 100) < 100 && !f.vacancy) bad("red", "RC-04", "Vacancy missing from net operating income", `Occupancy is ${f.occupancy}%, but the NOI makes no allowance for vacancy.`, { q: "occupancy", src: [["Occupancy", `${f.occupancy}%`, "occupancy"], ...(f.noi ? [["Net operating income", `QAR ${fmt(f.noi)}`, "noi"] as [string, string, string]] : [])] });
      else pass("RC-04");
    }
    if (have("RC-05", [["net operating income", f.noi], ["capitalisation yield", f.yield_pct], ["stated value", f.value]])) recalc("RC-05", "NOI ÷ yield differs from stated value", `NOI of QAR ${money(f.noi ?? 0)} at a yield of ${f.yield_pct}% does not give the stated value.`);
  }
  for (const rule of AI) skip(rule, "Not checked — this check needs an AI model, and this prototype has none");

  // Benchmark: by district and type, so it does not need a matching property (FR-1-10).
  const gates: NonNullable<Report["own"]>["gates"] = {};
  const benchRules = ["BM-01", "BM-02", "BM-03", "BM-04"];
  const full = comps.filter(isFull);
  const feed = SAMPLES.find((s) => BENCH[s] && DOCS[s]?.facts.type === f.type && DOCS[s]?.facts.district === f.district);
  const base = feed ? BENCH[feed] : undefined, sample = feed ? DOCS[feed] : undefined;
  let bench: Benchmark | undefined;
  const noBench = (why: string, title = "Benchmark not checked"): void => { for (const rule of benchRules) skip(rule, why); gates["benchmark"] = { title, text: `${why}.` }; };
  if (!f.type) noBench("Not checked — property type not found in the report");
  else if (!WITH_FEED.includes(f.type)) bad("info", "BM-NA", "Benchmark not applicable", NA);
  else if (!f.area || !f.value) noBench(`Not checked — ${f.area ? "stated value" : `${f.basis} area`} not found in the report`, f.area ? undefined : "Not comparable on feed basis");
  else if (!base || !sample) noBench(`Not checked — the simulated feed has no sales of this type${f.district ? ` in ${f.district}` : ""}`);
  else if (!valued || quarter(valued) !== quarter(sample.facts.valued)) noBench("Not checked — the simulated feed covers valuation dates in the last quarter of 2026");
  else {
    const sales = salesOf(base), place = (rate: number): number => Math.round(((sales.filter((s) => s.rate < rate).length + sales.filter((s) => s.rate === rate).length / 2) / base.n) * 100);
    const rate = f.value / f.area, median = medianOf(base), dev = (rate / median - 1) * 100, size = Math.abs(dev);
    const listed = SAMPLES.flatMap((s) => DOCS[s]?.comps.map((c) => c.ref) ?? []).filter((ref) => !SAMPLES.some((s) => BENCH[s]?.unverified?.includes(ref)));
    const unknown = full.filter((c) => c.ref && !listed.includes(c.ref));
    const sameIndex = full.length > 0 && quarter(meanDate(full.map((c) => c.date))) === quarter(meanDate(sample.comps.map((c) => c.date)));
    bench = { ...base, at: place(rate), comps: full.map((c) => place(c.rate)), unverified: unknown.map((c) => c.ref ?? ""), index: sameIndex ? base.index : Number.NaN };
    if (size > 10) bad(size > 20 ? "red" : "amber", "BM-01", `Rate is ${size.toFixed(1)}% ${dev < 0 ? "below" : "above"} the median`, `The report’s rate sits at P${bench.at} of ${base.n} peer sales.`, {
      q: "value", src: [["Stated value", `QAR ${fmt(f.value)}`, "value"], [f.basis === "unit" ? "Unit area" : "Plot area", `${money(f.area)} sqm`, "area"]], gap: bar(Math.round(rate), median, "This report, per sqm", "Peer median, per sqm", signed(dev, 1), "against the peer median", fmt),
    });
    else pass("BM-01");
    if (!full.length) for (const rule of benchRules.slice(1)) skip(rule, "Not checked — no table of comparables could be read");
    else {
      const [c] = unknown;
      if (c) bad("amber", "BM-02", `${unknown.length === 1 ? "One comparable" : `${unknown.length} comparables`} could not be verified`, `${unknown.length === 1 ? "Its quoted reference does" : "Their quoted references do"} not appear in any bulletin.`, { q: c.quote });
      else if (full.some((o) => !o.ref)) skip("BM-02", "Not checked — not every comparable has a reference");
      else pass("BM-02");
      if (full.every((o) => o.rate >= base.points[4]) || bench.comps.reduce((a, b) => a + b, 0) / full.length >= 80) bad("red", "BM-03", full.every((o) => o.rate >= base.points[4]) ? "All comparables are at or above P75" : "Comparables are at the high end of the market", `The comparables sit at ${list(bench.comps.map((p) => `P${p}`))} of the peer sales.`, { q: full[0]?.quote }); else pass("BM-03");
      if (!sameIndex) skip("BM-04", "Not checked — the simulated index does not cover the dates of these comparables");
      else if (Math.abs(base.index) > 8) bad("amber", "BM-04", `Market moved ${signed(base.index, 1)} since the comparables`, "The limit is 8% in either direction.", { q: full[0]?.quote }); else pass("BM-04");
    }
  }

  // Property match (FR-1-10), then the checks that need the bank's own data
  const match = SAMPLES.find((s) => DOCS[s]?.facts.plot === f.plot?.toUpperCase()) ?? null;
  const history: Valuation[] = [];
  let exposure: number | undefined, indexSince: number | undefined;
  if (!match || !valued || !f.value || !f.firm) {
    const why = match ? "Not checked — valuation date, value or valuer firm not found in the report" : loan ? "Not checked — the sample data has no valuation history for this property" : "Not checked — no matching property";
    for (const rule of ["VR-01", "VR-02", "GV-01", "GV-03"]) skip(rule, why);
    const text = match || loan ? `${why}.` : `${why}. ${f.plot ? `${f.plot} is` : "The plot number is"} not in the simulated collateral system, so there are no earlier valuations and no exposure to compare with.`;
    gates["variance"] = gates["governance"] = { title: match || loan ? "Not checked" : "No matching property found", text };
  } else {
    history.push(...(HISTORY[match] ?? []).filter((v) => v.label !== "This report" && daysBetween(v.date, valued) > 0));
    const second = history.find((v) => v.label === "Second valuation"), previous = history.find((v) => v.label === "Previous valuation");
    if (!history.length) gates["variance"] = { title: "No earlier valuation", text: "The simulated collateral system has no valuation of this property before this one." };
    history.push({ label: "This report", date: valued, value: f.value, firm: f.firm, method: METHOD[method], rate: f.rate ? `QAR ${fmt(f.rate)} per sqm, ${f.basis}` : "Not stated" });
    const sameQuarter = quarter(valued) === quarter(DOCS[match]?.facts.valued ?? TODAY);
    indexSince = sameQuarter ? INDEX_SINCE_PREVIOUS[match] : undefined;
    if (previous && indexSince !== undefined) {
      const change = changePct(previous.value, f.value), apart = change - indexSince;
      if (Math.abs(apart) > 10) bad("amber", "VR-01", `Value moved ${apart > 0 ? "above" : "below"} the market since the previous valuation`, `The value changed by ${signed(change, 1)} since ${previous.date}, and the district index by ${signed(indexSince, 1)}. The limit is 10 points apart.`, { q: "value", gap: bar(f.value, previous.value, "This report, QAR", "Previous valuation, QAR", signed(change, 1), "against the previous valuation") }); else pass("VR-01");
    } else if (!sameQuarter) skip("VR-01", "Not checked — the simulated index does not cover this valuation date");
    if (second) {
      const change = changePct(second.value, f.value), size = Math.abs(change);
      if (size > 10) bad(size > 20 ? "red" : "amber", "VR-02", `Value is ${size.toFixed(1)}% ${change < 0 ? "below" : "above"} the second valuation`, size > 20 ? "Variance above 20% is high." : "Variance above 10% is medium.", { q: "value", gap: bar(f.value, second.value, "This report, QAR", "Second valuation, QAR", signed(change, 1), "against the second valuation") }); else pass("VR-02");
    }
    exposure = EXPOSURE[match] ?? 0;
    HISTORY[id] = history;
    const run = sameFirmRun(id);
    if (run.length >= MAX_SAME_FIRM) bad("amber", "GV-01", "Third consecutive valuation by the same firm", `${firmName(f.firm)} also valued this property on ${list(run.slice(0, -1).reverse().map((v) => v.date))}.`, { q: "firm", src: [["Valuer named in report", firmName(f.firm), "firm"]], note: "Limit: Placeholder — to be set by bank policy." }); else pass("GV-01");
    if (exposure > DUAL_THRESHOLD && (!second || olderThan(second.date, 12, TODAY))) bad("amber", "GV-03", "Second valuation needed", "Exposure is above the threshold and there is no second valuation in the last 12 months.", { gap: bar(exposure, DUAL_THRESHOLD, "Exposure, QAR", "Threshold, QAR", fmt(exposure - DUAL_THRESHOLD), "QAR above the threshold"), note: "Threshold: Placeholder — to be set by bank policy." }); else pass("GV-03");
  }

  if (method === "comparison" || method === "income") {
    if (!equationOf(facts) || !f.value) gates["recalculation"] = { title: "Recalculation not checked", text: `${skipped.find(([rule]) => rule === (method === "comparison" ? "RC-01" : "RC-05"))?.[2] ?? "Not checked"}.` };
  } else if (method !== "dcf") gates["recalculation"] = { title: `${upper((METHOD[method].split(" / ")[1] ?? ""))}: no recalculation`, text: method === "other" ? "The method was not recognised, so nothing is recalculated. Manual review." : "Structural completeness checks only (CK-28…31); no recalculation." };

  const rank = { red: 0, amber: 1, info: 2 };
  findings.sort((a, b) => rank[a.sev] - rank[b.sev]);
  skipped.sort(([a], [b]) => a.localeCompare(b));
  const kind = f.type?.replace(/ \(.*/, "") ?? "Property";
  const report: Report = {
    id, prop: f.district ? `${kind}, ${f.district}` : kind, v: f.firm ?? "", m: METHOD[method], t: 50 + Number.parseInt(id.slice(1), 10), value: f.value === undefined ? "Not found" : `QAR ${money(f.value)}`, date: valued ?? "not found", f: findings,
    own: { file, title, fields: fieldsFrom(x, scanned), skipped, passed, match, gates, loan },
  };
  return { report, facts, bench, history, exposure, indexSince, comps: full.map((c, i) => ({ ref: c.ref ?? `Comparable ${i + 1}`, date: c.date, area: c.area, rate: c.rate, change: c.change ?? Number.NaN, adjusted: c.adjusted ?? Number.NaN })) };
}

/** Every field of the Extracted data tab, found or not. */
function fieldsFrom({ quotes, facts: f, method, comps, ...x }: Extract, scanned: string): Field[] {
  const field = (group: string, name: string, value: string | undefined, key: string): Field => {
    const quote = quotes[key];
    if (value !== undefined && quote) return { group, name, value, q: key, page: quote.page, quote: quote.text, state: "v" };
    return { group, name, value: "Not found", q: null, page: 0, quote: "", state: "n", why: `This value was not found in the text of the report${scanned && `. Note: ${scanned}`}.` };
  };
  const qar = (n: number | undefined): string | undefined => (n === undefined ? undefined : `QAR ${money(n)}`);
  const pct = (n: number | string | undefined): string | undefined => (n === undefined ? undefined : `${n}%`);
  const [approach = "", name = ""] = METHOD[method].split(" / ");
  return [
    field("Property", "District", f.district, "district"), field("Property", "Property type", f.type, "ptype"), field("Property", "Plot no.", f.plot, "plot"),
    field("Property", f.basis === "unit" ? "Unit area" : "Plot area", f.area === undefined ? undefined : `${money(f.area)} sqm (${f.basis})`, "area"),
    field("Property", "Built-up area", f.bua === undefined ? undefined : `${money(Number(f.bua.replaceAll(",", "")))} sqm (built-up)`, "bua"),
    field("Property", "Tenure", x.tenure, "tenure"), field("Property", "Permitted use", x.use, "permitted"), field("Property", "Reinstatement value", qar(x.reinstatement), "reinstatement"),
    field("Method", "Approach", approach, "method"), field("Method", "Method", upper(name), "method"),
    ...(method === "comparison" ? [field("Method", "Comparables", comps.length ? `${comps.length} sales` : undefined, comps[0]?.quote ?? "")] : []),
    ...(method === "income" ? [field("Income", "Gross rent", qar(f.rent), "rent"), field("Income", "Occupancy", pct(f.occupancy), "occupancy"), field("Income", "Vacancy allowance", pct(f.vacancy), "vacancy"), field("Income", "Operating costs", qar(f.costs), "costs"), field("Income", "Net operating income", qar(f.noi), "noi"), field("Income", "Capitalisation yield", pct(f.yield_pct), "yield")] : []),
    ...(method === "dcf" ? [field("DCF", "Discount rate", pct(f.discount), "discount"), field("DCF", "Exit yield", pct(f.exit), "exit"), field("DCF", "Holding period", f.years === undefined ? undefined : `${f.years} years`, "holding"), field("DCF", "Terminal value share", pct(x.terminal), "terminal")] : []),
    field("Valuation", "Market value", qar(f.value), "value"), field("Valuation", "Value in words", f.words && fmt(numberFromWords(f.words) ?? 0), "words"),
    ...(method === "comparison" ? [field("Valuation", "Adopted rate", f.rate === undefined ? undefined : `QAR ${money(f.rate)} per sqm`, "rate")] : []),
    ...(f.restricted ? [field("Valuation", "Value under restricted marketing period (special assumption)", qar(f.restricted.value), "rvalue"), field("Valuation", "Restricted marketing period", `${f.restricted.days} days`, "rdays")] : []),
    field("Dates", "Instruction date", f.instructed, "idate"), field("Dates", "Inspection date", f.inspected, "inspection"), field("Dates", "Valuation date", f.valued, "vdate"), field("Dates", "Report date", f.reported, "rdate"),
    field("Valuer", "Firm", f.firm && firmName(f.firm), "firm"), field("Valuer", "Registration number", quotes["registration"]?.text.split(" ").at(-1), "registration"), field("Valuer", "Independence statement", "Stated", "independence"),
    field("Engagement", "Purpose", quotes["purpose"] && (/lending|loan|mortgage|collateral|facility/i.test(quotes["purpose"].text) ? "Secured lending" : quotes["purpose"].text), "purpose"), field("Engagement", "Basis of value", quotes["basis"] && (/market value/i.test(quotes["basis"].text) ? "Market Value" : quotes["basis"].text), "basis"),
  ];
}

const live = new Map<string, Report>();
/** Puts the uploaded report beside the samples, so that every screen finds it by its id. */
export function reportFrom(u: Upload): Report {
  const known = live.get(u.id);
  if (known?.own?.file === u.file && DOCS[u.id]?.quotes === u.x.quotes) return known;
  const { report, facts, comps, bench, history, exposure, indexSince } = check(u);
  DOCS[u.id] = { titles: u.x.pages.map((p) => p.title), sizes: u.x.pages.map((p) => [p.width, p.height]), size: u.size, facts, comps, quotes: u.x.quotes };
  for (const [table, value] of [[BENCH, bench], [HISTORY, history], [EXPOSURE, exposure], [INDEX_SINCE_PREVIOUS, indexSince]] as [Record<string, unknown>, unknown][]) {
    if (value === undefined) delete table[u.id]; else table[u.id] = value;
  }
  live.set(u.id, report);
  return report;
}
