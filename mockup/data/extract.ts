// Finds the values of an uploaded report by their usual wordings. No AI: a value that is not found stays "Not found" (FR-1-9).
import type { Facts, Quote } from "./docs.ts";
import { boxesOf, type PageText } from "./read.ts";
import { DATE, NUMBER, NUMBER_WORD, SQFT, dateOf, numberFromWords, numberOf } from "./words.ts";
import { FIRM_NAMES, firmCode } from "./names.ts";

export type Method = "comparison" | "income" | "dcf" | "residual" | "profits" | "drc" | "other";
export interface FoundComp { ref?: string; date?: string; area?: number; rate?: number; change?: number; adjusted?: number; quote: string }
export interface Extract {
  pages: { title: string; width: number; height: number }[];
  scans: number[];
  quotes: Record<string, Quote>;
  facts: Partial<Omit<Facts, "kind">>;
  method: Method;
  use?: string; tenure?: string; reinstatement?: number; terminal?: string;
  comps: FoundComp[];
}

const MONEY = `(?:QAR|QR|Qatari Riyals?)\\s*(?<v>${NUMBER})(?:\\s*(?<m>million|mn|m)\\b)?`;
const AREA = `(?<v>${NUMBER})\\s*(?<u>sq\\.?\\s?m(?:et(?:re|er)s?)?|m²|m2|square met(?:re|er)s?|sq\\.?\\s?f(?:ee)?t|ft²|square f(?:ee|oo)t)(?![a-z])`;
const IS = "(?:\\s*[:\\t]\\s*|\\s+(?:is|was|of|at|on|being)\\s+|\\s+)"; // between a label and its value
const PCT = "(?<v>\\d{1,3}(?:\\.\\d+)?)\\s?%";
const KINDS = "vacant land|plot of land|villa|apartment|flat|shop|showroom|retail unit|office|warehouse|residential building|compound|hotel|labour accommodation";

// First pattern that fits wins, from the first page to the last. (?<q>…) is the quote, or else the whole match; (?<v>…) the value.
const LOOK: Record<string, string[]> = {
  vdate: [`(?:valuation date|date of (?:the )?valuation|effective date)${IS}(?<q>(?<v>${DATE}))`, `(?<q>as (?:at|of) (?<v>${DATE}))`],
  rdate: [`(?:report date|date of (?:the |this )?report|date of issue|issued on)${IS}(?<q>(?<v>${DATE}))`, `signed [^\\n]{0,60}?(?<q>(?<v>${DATE}))`],
  idate: [`instructed by [\\w ]{2,40} on (?<v>${DATE})`, `(?:instruction date|date of instructions?|instructed on|instructions? (?:dated|received(?: on)?))${IS}(?<v>${DATE})`],
  inspection: [`inspected (?:by us )?on (?<v>${DATE})`, `(?:inspection date|date of (?:the )?inspection)${IS}(?<v>${DATE})`, `inspection [\\w ]{0,40}\\bon (?<v>${DATE})`],
  itype: ["internally and externally|internal and external|external(?:ly)? only|full inspection|drive-by|desktop"],
  firm: [`prepared by\\s+(?<v>${Object.values(FIRM_NAMES).join("|")}|Valuer V\\d{2})\\b`, "(?:valuer firm|valuation firm|valuation company|prepared by|firm)\\s*[:\\t]\\s*(?<v>[^\\n\\t.:]{3,50})", "prepared by\\s+(?<v>(?-i:[A-Z])[^\\n\\t.:]{2,50})"],
  client: ["client\\s*[:\\t]\\s*[^\\n\\t]*bank[^\\n\\t]*", "instructed by [^\\n.]{0,40}bank", "bank is our client"],
  user: ["intended users?[^.\\n]*"],
  purpose: ["secured lending", "(?:loan|mortgage|lending|collateral) (?:security )?purposes?", "security for (?:a|the) (?:loan|mortgage|facility)", "purpose(?: of (?:the |this )?valuation)?(?:\\s*[:\\t]\\s*| is )[^.\\n]{3,80}"],
  basis: ["basis of (?:value\\s*[:\\t]\\s*)?market value", "basis of value(?:\\s*[:\\t]\\s*| is )[^.\\n]{3,60}"],
  ptype: [`(?:property|asset|subject) (?:is|comprises|consists of) (?<q>(?<v>an? (?:[\\w-]+ ){0,5}?(?:${KINDS})(?: building)?\\b))`, `(?:property type|type of property|property)\\s*[:\\t]\\s*(?<q>(?<v>[^\\n\\t]*\\b(?:${KINDS})\\b[^\\n\\t]*))`, `(?<q>(?<v>\\b(?:${KINDS})\\b))`],
  district: ["(?:situated|located) in (?:the district of )?(?<v>(?-i:[A-Z][\\w'-]+(?: [A-Z][\\w'-]+){0,2}))", "(?:district|location|area name)\\s*[:\\t]\\s*(?<v>(?-i:[A-Z][\\w'-]+(?: [A-Z][\\w'-]+){0,2}))"],
  plot: ["(?:plot|parcel) (?:no\\.?|number|ref(?:erence)?)\\s*[:\\t]?\\s*(?<v>PLOT-\\d+|[A-Z]*-?\\d[\\w/-]*)", "\\bPIN\\s*(?:no\\.?)?\\s*[:\\t]?\\s*(?<v>\\d[\\d/-]*)", "(?<v>PLOT-\\d+)"],
  tenure: ["held (?:on a )?(?<v>freehold|leasehold|usufruct)", "(?:tenure|interest|title)\\s*[:\\t]\\s*(?<v>freehold|leasehold|usufruct)", "(?<v>freehold|leasehold|usufruct)"],
  permitted: ["property to be (?<q>(?<v>(?:used|developed)[^.]{3,60}))\\.", "permitted use\\s*[:\\t]\\s*(?<q>(?<v>[^\\n\\t]{3,60}))"],
  plotArea: [`(?:plot|land|site) area of ${AREA}`, `(?:plot|land|site) area${IS}${AREA}`],
  unitArea: [`(?:floor|unit|apartment) area of ${AREA}`, `(?:net |internal |gross )*(?:floor|unit|apartment) area${IS}${AREA}`],
  bua: [`(?:total )?(?:built-?\\s?up area|BUA|gross floor area)[^.\\d]{0,40}?${AREA}`],
  source: ["(?:taken from|measured|measurement|according to|as per|source:)[^.\\n]*"],
  condition: ["\\b(?:in|of) (?:an? )?(?:very )?(?:good|fair|poor|average|excellent|reasonable) (?:state|condition|repair)[^.\\n]*", "condition\\s*[:\\t]\\s*[^\\n\\t]{3,60}", "ready (?:for development|to occupy)"],
  method: ["the (?:market|income|cost|residual|profits) approach and the (?<v>[\\w -]{3,40}?) method", "(?:valuation )?(?:method|methodology|approach)(?: used| adopted| of valuation)?\\s*[:\\t]\\s*(?<v>[^\\n\\t]{3,60})", "(?:using|used|adopted|applied|by) the (?<v>[\\w -]{3,40}?) (?:method|approach)"],
  rate: [`(?:we (?:have )?)?adopt(?:ed)? (?:an? |the )?(?:[\\w-]+ ){0,2}rate of ${MONEY}\\s*(?:per|/)\\s*(?<u>sq\\.?\\s?\\w+|sqm|m²|m2|square \\w+)`, `adopted (?:market )?rate${IS}${MONEY}\\s*(?:per|/)\\s*(?<u>sq\\.?\\s?\\w+|sqm|m²|m2|square \\w+)`],
  value: [`(?:the )?market value(?: of the property)? (?:is|to be|at|of)[^\\d.]{0,40}?${MONEY}`, `(?:market value|opinion of value|valuation figure|value conclusion)\\s*[:\\t]\\s*${MONEY}`, `market value[^\\d.]{0,60}?${MONEY}`],
  words: [`(?<v>\\b${NUMBER_WORD}(?:[\\s-]+${NUMBER_WORD})+)\\s+(?:Qatari Riyals?|QAR|Riyals?)`, `(?:Qatari Riyals?|QAR|Riyals?)\\s+(?<v>${NUMBER_WORD}(?:[\\s-]+${NUMBER_WORD})+)`],
  rdays: ["an? restricted marketing period of (?<v>\\d{1,3}) days"],
  rvalue: [`restricted marketing period[^.]{0,80}?(?<q>${MONEY})`],
  assumptions: ["(?:relies on|based on|subject to|following) [^.\\n]{0,30}assumptions?[^.\\n]*", "assumptions?\\s*[:\\n][^.]{10,120}"],
  special: ["no special assumptions? (?:have|has) been made", "special assumptions?[^.]{5,120}"],
  independence: ["independent of the bank, the borrower and the owner", "\\bindependent (?:of|from|valuers?)\\b[^.]{0,80}", "no (?:known |actual |potential )*conflicts? of interest"],
  registration: ["registration (?:number|no\\.?)(?:\\s+is|\\s*[:\\t])?\\s*(?<v>[A-Z0-9][\\w/-]{2,})"],
  qualification: ["qualifications?\\s*[:\\t]\\s*[^\\n\\t]{3,60}", "\\b(?:MRICS|FRICS|registered (?:real estate )?valuer|qualified valuer)\\b"],
  signed: ["signed (?:for|by|on)[^\\n]{3,80}", "signature\\s*[:\\t]\\s*[^\\n]{3,60}"],
  currency: ["qatari riyals?|\\bQAR\\b"],
  rent: [`gross (?:annual )?rent(?:al income)?\\s*(?:is|[:\\t])?\\s*(?:QAR\\s*)?(?<v>${NUMBER})`],
  occupancy: [`${PCT} of the (?:[\\w-]+ )?(?:area|building|units) (?:is|are) (?:let|occupied)`, `occupancy(?: rate)?${IS}${PCT}`],
  vacancy: [`(?:vacancy|void)(?: allowance| rate)?,?${IS}${PCT}(?:[ \\t]+[-−(]?${NUMBER}\\)?)?`],
  costs: [`(?:operating|running) (?:costs|expenses)\\s*[:\\t]?\\s*(?:QAR\\s*)?[-−(]?(?<v>${NUMBER})\\)?`],
  noi: [`net (?:operating )?income(?:\\s*\\(NOI\\))?(?: is|\\s*:)?\\s*(?<q>${MONEY}(?: per annum| a year)?)`, `(?:net operating income|NOI)\\s*[:\\t]\\s*(?<v>${NUMBER})`],
  yield: [`an? (?:capitali[sz]ation|all[- ]risks?|net initial) (?:yield|rate) of ${PCT}`, `(?:capitali[sz]ation (?:yield|rate)|cap rate|(?<!exit )yield)${IS}${PCT}`],
  discount: [`discount rate${IS}${PCT}`], exit: [`exit yield${IS}${PCT}`],
  holding: [`(?:holding|hold|cash flow) period${IS}(?<v>\\d{1,2}) years`],
  terminal: [`terminal value(?: share)?${IS}${PCT}(?: of the total)?`],
  reinstatement: [`reinstatement (?:value|cost)[^.\\d]{0,30}?${MONEY}`],
  assumed: ["assumed fully let"],
  // What CK-29 to CK-31 look for.
  gdv: ["gross development value|\\bGDV\\b"], construction: ["construction costs?"], finance: ["finance costs?"], profit: ["developer'?s'? profit"],
  trading: ["trading (?:figures|accounts|history)|turnover"], operating: ["operating profit|\\bEBITDA\\b"],
  replacement: ["replacement cost"], depreciation: ["depreciation|obsolescence"],
};
const PATTERNS = Object.entries(LOOK).map(([key, list]) => [key, list.map((p) => new RegExp(p, "dgi"))] as const);

interface Hit { page: PageText; start: number; end: number; v: string; u: string; m: string }

function find(pages: PageText[], patterns: readonly RegExp[]): Hit | null {
  // Phrases over a line break come last, so they never replace one that stands on one line.
  for (const key of ["text", "flow"] as const) for (const pattern of patterns) for (const page of pages) for (const m of page[key].matchAll(pattern)) {
    const [start, end] = m.indices?.groups?.["q"] ?? m.indices?.[0] ?? [0, 0];
    if (end > start) return { page, start, end, v: m.groups?.["v"] ?? m[0], u: m.groups?.["u"] ?? "", m: m.groups?.["m"] ?? "" };
  }
  return null;
}

const flat = (t: string): string => t.replace(/\s+/g, " ");
/** The quote as it stands on the page, with the words around it. */
function quoteAt(page: PageText, start: number, end: number): Quote {
  // The words around it stop at the sentence, the table cell or the heading.
  const before = page.text.slice(Math.max(0, start - 90), start).replace(/\n$/, "\t").split(/\t|[.:]\s|\n(?=[A-Z0-9•])/).at(-1) ?? "";
  const after = page.text.slice(end, end + 70).split(/\t|(?<=\.)\s|\n(?=[A-Z0-9•])/)[0] ?? "";
  return {
    page: page.n, text: flat(page.text.slice(start, end)), boxes: boxesOf(page, start, end),
    before: flat(before.length === 90 ? before.replace(/^\S*\s/, "") : before), after: flat(after.length === 70 ? after.replace(/\s\S*$/, "") : after),
  };
}

type Column = "no" | "ref" | "date" | "area" | "price" | "rate" | "change" | "adjusted" | "";
const columnOf = (head: string): Column =>
  /^(no\.?|#|comp(arable)?( no\.?)?)$/i.test(head) ? "no" : /\bref|transaction/i.test(head) ? "ref" : /adjusted/i.test(head) ? "adjusted" : /\badj/i.test(head) ? "change" : /date/i.test(head) ? "date"
  : /rate|per sq|\/ ?sq/i.test(head) ? "rate" : /area|size/i.test(head) ? "area" : /price|value|consideration/i.test(head) ? "price" : "";

/** The rows of the comparables tables. Two tables with the same numbering are read as one. */
function comparables(pages: PageText[], quotes: Record<string, Quote>): FoundComp[] {
  const found = new Map<string, FoundComp>();
  for (const page of pages) {
    let columns: Column[] = [], row = 0, at = 0, unit = 1;
    for (const line of page.text.split("\n")) {
      const start = at, cells = line.split("\t").map((c) => c.trim());
      at += line.length + 1;
      const heads = cells.map(columnOf);
      if (cells.length >= 3 && !/\d{3}/.test(line) && new Set(heads.filter((h) => h && h !== "no")).size >= 2) { columns = heads; row = 0; unit = /sq\.? ?f/i.test(line) ? SQFT : 1; continue; }
      if (!columns.length) continue;
      if (cells.length !== columns.length) { if (row) columns = []; continue; }
      row++;
      const key = cells[columns.indexOf("no")]?.match(/\d+/)?.[0] ?? String(row);
      const isNew = !found.has(key), comp: FoundComp = found.get(key) ?? { quote: `comp${key}` };
      columns.forEach((column, i) => {
        const cell = cells[i] ?? "", digits = cell.match(new RegExp(NUMBER))?.[0];
        if (column === "ref" && cell) comp.ref ??= cell;
        if (column === "date") { const date = cell.match(new RegExp(DATE, "i"))?.[0]; const d = date && dateOf(date); if (d) comp.date ??= d; }
        if (column === "area" && digits) comp.area ??= numberOf(digits) * unit;
        if (column === "rate" && digits) comp.rate ??= Math.round((numberOf(digits) / unit) * 100) / 100;
        if (column === "adjusted" && digits) comp.adjusted ??= Math.round((numberOf(digits) / unit) * 100) / 100;
        if (column === "change") { const n = /%/.test(cell) && digits ? numberOf(digits) * (/^[-−(]/.test(cell) ? -1 : 1) : /^(none|nil|0|-|–)$/i.test(cell) ? 0 : null; if (n !== null) comp.change = (comp.change ?? 0) + n; }
      });
      if (isNew && !comp.date && !comp.rate) continue; // not a comparables table
      if (isNew) quotes[comp.quote] = quoteAt(page, start, start + line.length);
      found.set(key, comp);
    }
  }
  return [...found.values()];
}

const methodOf = (text: string): Method =>
  /dcf|discounted cash/i.test(text) ? "dcf" : /residual/i.test(text) ? "residual" : /profits/i.test(text) ? "profits" : /depreciated|replacement|\bdrc\b|^cost/i.test(text) ? "drc"
  : /capitali[sz]ation|investment/i.test(text) ? "income" : /compar|market|sales/i.test(text) ? "comparison" : "other";
/** Type names as in the simulated feeds. */
const typeOf = (text: string): string =>
  /vacant|plot of land/i.test(text) ? "Vacant land" : /apartment|flat/i.test(text) ? "Apartment (residential unit)" : /villa/i.test(text) && !/compound/i.test(text) ? "Villa (residence)"
  : /shop|showroom|retail/i.test(text) ? "Shop (commercial)" : /office/i.test(text) ? "Office building (commercial)" : /warehouse/i.test(text) ? "Warehouse (commercial)" : /hotel/i.test(text) ? "Hotel (commercial)" : "Residential building";
const useOf = (text: string): string => (/home|resid|famil|villa|apartment|hous/i.test(text) ? "Residential" : /shop|office|commerc|retail/i.test(text) ? "Commercial" : flat(text));

export function extract(pages: PageText[]): Extract {
  const quotes: Record<string, Quote> = {}, hits: Record<string, Hit> = {};
  for (const [key, patterns] of PATTERNS) { const hit = find(pages, patterns); if (hit) hits[key] = hit; }
  const facts: Extract["facts"] = {}, out: Extract = { pages: pages.map(({ title, width, height }) => ({ title, width, height })), scans: pages.filter((p) => p.scan).map((p) => p.n), quotes, facts, method: "other", comps: [] };
  /** Keeps the quote only when the value could be read. */
  const take = <T>(key: string, read: (h: Hit) => T | null, set: (v: T) => void, name = key): void => {
    const hit = hits[key], v = hit && read(hit);
    if (!hit || v === null || v === undefined || (typeof v === "number" && !Number.isFinite(v))) return;
    set(v);
    quotes[name] = quoteAt(hit.page, hit.start, hit.end);
  };
  const number = (h: Hit): number => numberOf(h.v, h.m), date = (h: Hit): string | null => dateOf(h.v);
  const sqm = (h: Hit): number => Math.round(numberOf(h.v) * (/f/i.test(h.u) ? SQFT : 1) * 100) / 100;

  take("vdate", date, (v) => { facts.valued = v; });
  take("rdate", date, (v) => { facts.reported = v; });
  take("idate", date, (v) => { facts.instructed = v; });
  take("inspection", date, (v) => { facts.inspected = v; });
  take("firm", (h) => firmCode(h.v), (v) => { facts.firm = v; });
  take("ptype", (h) => typeOf(h.v), (v) => { facts.type = v; });
  take("district", (h) => flat(h.v), (v) => { facts.district = v; });
  take("plot", (h) => h.v, (v) => { facts.plot = v; });
  take("tenure", (h) => h.v.replace(/^./, (c) => c.toUpperCase()), (v) => { out.tenure = v; });
  take("permitted", (h) => useOf(h.v), (v) => { out.use = v; });
  take("method", (h) => methodOf(h.v), (v) => { out.method = v; });
  facts.basis = facts.type?.startsWith("Apartment") ? "unit" : "plot";
  take(facts.basis === "unit" ? "unitArea" : "plotArea", sqm, (v) => { facts.area = v; }, "area");
  take("bua", sqm, (v) => { facts.bua = v.toLocaleString("en-US"); });
  take("rate", (h) => Math.round((number(h) / (/f/i.test(h.u) ? SQFT : 1)) * 100) / 100, (v) => { facts.rate = v; });
  take("value", number, (v) => { facts.value = v; });
  take("words", (h) => (/million|thousand/i.test(h.v) && numberFromWords(h.v) !== null ? flat(h.v) : null), (v) => { facts.words = v; });
  take("rent", number, (v) => { facts.rent = v; });
  take("occupancy", number, (v) => { facts.occupancy = v; });
  take("vacancy", number, (v) => { facts.vacancy = v; });
  take("costs", number, (v) => { facts.costs = v; });
  take("noi", number, (v) => { facts.noi = v; });
  take("yield", (h) => h.v, (v) => { facts.yield_pct = v; });
  take("discount", (h) => h.v, (v) => { facts.discount = v; });
  take("exit", (h) => h.v, (v) => { facts.exit = v; });
  take("holding", number, (v) => { facts.years = v; });
  take("terminal", (h) => h.v, (v) => { out.terminal = v; });
  take("reinstatement", number, (v) => { out.reinstatement = v; });
  const days = hits["rdays"] && number(hits["rdays"]);
  if (days) take("rvalue", number, (value) => { facts.restricted = { value, days }; quotes["rdays"] = quoteAt(hits["rdays"]!.page, hits["rdays"]!.start, hits["rdays"]!.end); });
  // Statements that are only looked for.
  for (const key of ["itype", "client", "user", "purpose", "basis", "source", "condition", "assumptions", "special", "independence", "registration", "qualification", "signed", "currency", "assumed", "gdv", "construction", "finance", "profit", "trading", "operating", "replacement", "depreciation"]) take(key, (h) => h.v, () => undefined);
  out.comps = comparables(pages, quotes);
  return out;
}

/** Enough of what every valuation report has. Anything else is refused, so that no results are made up. */
export function isValuation(x: Extract, pages: PageText[]): boolean {
  if (!pages.some((p) => /valuation|market value|appraisal/i.test(p.text))) return false;
  const { valued, value, plot, area, rate, noi, inspected } = x.facts;
  const signs = [valued, value, plot, area, rate ?? noi, inspected, x.quotes["basis"], x.method !== "other"].filter(Boolean).length;
  return signs >= 4 && (value !== undefined || valued !== undefined);
}
