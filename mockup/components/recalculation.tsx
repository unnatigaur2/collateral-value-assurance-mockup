"use client";

import { useState } from "react";
import { equation, money, signed, type Equation } from "../data/calc.ts";
import { fmt, type Report } from "../data/canvas.ts";
import { docOf, quoteOf, type Facts } from "../data/docs.ts";
import { useSession } from "./session.tsx";
import { st } from "./st.ts";
import { Badge, SeverityBadge } from "./ui.tsx";

export function Recalculation({ r }: { r: Report }): React.JSX.Element {
  const { facts } = docOf(r.id);
  const eq = equation(r.id);
  if (!eq) return <CompletenessOnly id={r.id} />;
  return (
    <div className="fade co">
      <Formula id={r.id} eq={eq} />
      {facts.kind === "comparison" ? <Adjustments r={r} /> : <NetIncome facts={facts} />}
      {facts.restricted && <RestrictedMarketing id={r.id} marketValue={facts.value} {...facts.restricted} />}
    </div>
  );
}

const Result = ({ rule, ok }: { rule: string; ok: boolean }): React.JSX.Element => (ok ? <Badge kind="ok" icon="✓">{rule} no finding</Badge> : <SeverityBadge sev="red" text={`${rule} red`} />);

function Formula({ id, eq }: { id: string; eq: Equation }): React.JSX.Element {
  const { wide } = useSession();
  const [at, setAt] = useState(0);
  const item = eq.items[at];
  const quote = quoteOf(id, item?.quote);
  return (
    <section className="dk co" style={{ padding: "24px 26px", gap: 20 }} aria-label="Recalculation">
      <div className="ro">{eq.ok ? <Badge kind="ok" icon="✓">No finding</Badge> : <SeverityBadge sev="red" />}<h2>{eq.title}</h2><span className="mu end">Select a figure to see its source</span></div>
      <div className="eq">
        {eq.items.map(({ op, label, value, unit, quote: q }, i) => {
          const style = { animationDelay: `${i * 130}ms` };
          return [
            op && <span key={`${label}-op`} className="eo">{op}</span>,
            q ? <button key={label} type="button" className={at === i ? "ei on" : "ei"} style={style} aria-pressed={at === i} onClick={() => { setAt(i); }}><span className="mu b">{label}</span><strong>{value}</strong><span className="mu">{unit}, page {quoteOf(id, q)?.page}</span></button>
              : <div key={label} className="ei out" style={style}><span className="mu b">{label}</span><strong>{value}</strong><span className="mu">{unit}</span></div>,
          ];
        })}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: wide ? "1.35fr 1fr" : "minmax(0, 1fr)", gap: 26, alignItems: "center" }}>
        <div>
          <div className="ro" style={{ alignItems: "baseline", paddingBottom: 8 }}><strong style={st("font-size: 54px; line-height: 1; letter-spacing: -.05em")}>{eq.tip}</strong><span className="mu" style={{ fontSize: 17 }}>{eq.diff}</span></div>
          <div className="gap" style={{ height: 42, background: "#17376B" }}><i className="a" style={{ width: `${eq.ok ? 100 : eq.share * 100}%`, background: "#DFB642" }} />{!eq.ok && <i className="x" style={{ flex: "1 1 0" }} />}</div>
          <p className="mu" style={{ paddingTop: 8 }}>Tolerance 0.5%</p>
        </div>
        {item && quote && (
          <div key={at} className="fade" style={st("background: #FFFFFF; color: #1B1B1A; border-radius: 6px; padding: 18px 22px; min-height: 128px")}>
            <p className="s" style={st("display: flex; justify-content: space-between; color: #575756")}><span>{item.label}</span><span>Page {quote.page}</span></p>
            <p style={st("font-size: 19px; line-height: 1.55; padding-top: 10px")}>{quote.before}<mark className="mk on">{quote.text}</mark>{quote.after}</p>
          </div>
        )}
      </div>
    </section>
  );
}

function Adjustments({ r }: { r: Report }): React.JSX.Element {
  const { facts, comps } = docOf(r.id);
  const [at, setAt] = useState(0);
  const cur = comps[at], adopted = facts.rate ?? 0;
  const all = comps.flatMap((c) => [c.rate, c.adjusted]);
  const low = Math.min(...all), range = Math.max(...all) - low;
  const x = (n: number): number => 24 + ((n - low) / range) * 68;
  const after = comps.map((c) => c.adjusted), min = Math.min(...after), max = Math.max(...after);
  const change = (n: number): string => (n ? signed(n, 0) : "0%");
  const wordsOff = r.f.some((f) => f.rule === "CK-24");
  return (
    <div className="two">
      <section className="pn co" aria-label="Comparable adjustments">
        <div className="ro"><h2>Comparable adjustments</h2><span className="end"><Result rule="RC-02" ok /></span></div>
        <div className="plot" style={{ height: 196 }}>
          <span className="band" style={st(`left: ${x(adopted)}%; width: 2px; top: 22px; bottom: 4px; background: var(--in)`)} />
          <span className="lab b" style={{ left: `${x(adopted)}%`, top: 0 }}>Adopted {fmt(adopted)}</span>
          {comps.map((c, i) => {
            const pick = (): void => { setAt(i); };
            const a = x(c.rate), b = x(c.adjusted);
            return (
              <button key={c.ref} type="button" style={st(`position: absolute; left: 0; right: 0; width: 100%; height: 44px; top: ${34 + i * 52}px; border-radius: 12px${at === i ? "; background: var(--sel)" : ""}`)} aria-label={`Comparable ${i + 1}, rate ${fmt(c.rate)}, adjusted ${change(c.change)}, to ${fmt(c.adjusted)}`} onMouseEnter={pick} onFocus={pick} onClick={pick}>
                <span style={st("position: absolute; left: 12px; top: 10px; font-weight: 700")}>Comparable {i + 1}</span>
                <span className="band" style={st(`left: ${Math.min(a, b)}%; width: ${Math.abs(b - a)}%; top: 20px; height: 4px; background: var(--g2)`)} />
                <span className="band" style={st(`left: ${a}%; margin-left: -8px; top: 14px; width: 16px; height: 16px; border-radius: 50%; background: var(--sf); border: 3px solid var(--g2)`)} />
                <span className="band" style={st(`left: ${b}%; margin-left: -9px; top: 13px; width: 18px; height: 18px; border-radius: 50%; background: var(--g1)`)} />
              </button>
            );
          })}
        </div>
        {cur && <p className="rd"><strong>{money(cur.rate)} → {money(cur.adjusted)}</strong><span>Comparable {at + 1}, adjusted {change(cur.change)}</span><span className="mu">matches the report</span></p>}
        <p className="mu s">○ rate in the report, ● after adjustment, QAR per sqm. All {comps.length === 3 ? "three" : comps.length} match the report, page {quoteOf(r.id, "comps")?.page}.</p>
      </section>
      <div className="co">
        <section className="pn co" style={{ gap: 8 }}><span><Result rule="RC-03" ok /></span><h2>The adopted rate fits its evidence</h2><p>{money(adopted)} is within the adjusted range, {money(min)} to {money(max)}.</p></section>
        <section className="pn co" style={{ gap: 8 }}><span><Result rule="CK-24" ok={!wordsOff} /></span><h2>Words and figures {wordsOff ? "differ" : "agree"}</h2><div className="kv" style={{ border: 0 }}><span className="mu">Figures, page {quoteOf(r.id, "value")?.page}</span><strong>{fmt(facts.value)}</strong></div><div className="kv"><span className="mu">Words, page {quoteOf(r.id, "words")?.page}</span><strong>{facts.words.toLowerCase()}</strong></div></section>
      </div>
    </div>
  );
}

function NetIncome({ facts }: { facts: Facts }): React.JSX.Element {
  const { rent = 0, vacancy = 0, costs = 0, noi = 0, occupancy = 100 } = facts;
  const missing = occupancy < 100 && !vacancy;
  const allowance = (rent * vacancy) / 100, scale = 140 / rent;
  // label, shown value, bar height and bar bottom in QAR, colour. A bar without height is a missing allowance.
  const bars: [string, string, number, number, string][] = [
    ["Gross rent", money(rent), rent, 0, "var(--g1)"],
    ["Vacancy allowance", missing ? "Not found" : `−${money(allowance)}`, allowance, rent - allowance, "var(--g2)"],
    ["Operating costs", `−${money(costs)}`, costs, noi, "var(--g2)"],
    ["NOI in report", money(noi), noi, 0, "var(--g1)"],
  ];
  return (
    <section className="pn co" aria-label="Net operating income">
      <div className="ro">{missing ? <SeverityBadge sev="red" /> : <Badge kind="ok" icon="✓">No finding</Badge>}<h2>{missing ? "RC-04 Vacancy missing from net operating income" : "RC-04 Net operating income includes vacancy"}</h2><span className="mu end">QAR per annum</span></div>
      <div className="plot" style={{ height: 214 }}>
        {bars.map(([label, value, height, bottom, colour], i) => {
          const left = 4 + i * 25, top = 182 - (bottom + height) * scale;
          return [
            <span key={`${label}-bar`} className="band" style={st(`left: ${left}%; width: 17%; ${height ? `height: ${height * scale}px; top: ${top}px; background: ${colour}` : "height: 44px; top: 42px; border: 2px dashed #A61B12"}`)} />,
            <span key={`${label}-value`} className="lab" style={{ left: `${left + 8.5}%`, top: top - 26, color: height ? undefined : "var(--red)" }}><strong style={{ fontSize: 17 }}>{value}</strong></span>,
            <span key={label} className="lab mu" style={{ left: `${left + 8.5}%`, top: 188 }}>{label}</span>,
          ];
        })}
      </div>
      <p>{missing ? `Occupancy is ${occupancy}%, but the report’s NOI makes no allowance for vacancy.` : `Occupancy is ${occupancy}% and the report allows ${vacancy}% for vacancy.`}</p>
    </section>
  );
}

function CompletenessOnly({ id }: { id: string }): React.JSX.Element {
  const f = docOf(id).facts;
  // What CK-28 looks for, CVA-SPEC.md §12 (M2).
  const inputs: [string, string, string][] = [
    ["Discount rate stated", `${f.discount}%`, "discount"],
    ["Exit yield stated", `${f.exit}%`, "exit"],
    ["Holding period stated", `${f.years} years`, "holding"],
    ["Terminal value share disclosed", quoteOf(id, "terminal")?.text.match(/[\d.]+%/)?.[0] ?? "", "terminal"],
  ];
  return (
    <section className="fade co" style={{ flex: "1 1 auto", justifyContent: "center", alignItems: "flex-start", padding: "30px 8%" }}>
      <p style={st("font-size: 46px; line-height: 1.04; letter-spacing: -.04em; font-weight: 700; max-width: 780px")}>Discounted cash flow is not recalculated</p>
      <p className="mu" style={{ fontSize: 18, maxWidth: 660 }}>Structural completeness checks only (CK-28…31); no recalculation. The same applies to residual, profits and DRC reports.</p>
      <div className="pn co" style={{ width: "100%", maxWidth: 660, gap: 4 }}>
        <div className="ro" style={{ paddingBottom: 8 }}><h2>CK-28 DCF completeness</h2><span className="end"><Badge kind="ok" icon="✓">No finding</Badge></span></div>
        {inputs.map(([label, value, q]) => <div key={label} className="kv"><span>{label}</span><span className="ro" style={{ gap: 12 }}><strong>{value}</strong><span className="mu">Page {quoteOf(id, q)?.page}</span><Badge kind="ok" icon="✓">Yes</Badge></span></div>)}
      </div>
    </section>
  );
}

function RestrictedMarketing({ id, marketValue, value, days }: { id: string; marketValue: number; value: number; days: number }): React.JSX.Element {
  const ratio = ((value / marketValue) * 100).toFixed(1);
  const quote = quoteOf(id, "rvalue");
  return (
    <section className="pn co" aria-label="Value under restricted marketing period">
      <div className="ro"><h2>Value under restricted marketing period (special assumption)</h2><span className="end"><Badge kind="no" icon="–">No pass or fail</Badge></span></div>
      <div className="ro" style={{ alignItems: "baseline" }}><strong style={st("font-size: 44px; line-height: 1; letter-spacing: -.045em")}>{ratio}%</strong><span className="mu" style={{ fontSize: 17 }}>of market value, over a disclosed period of {days} days</span></div>
      <div className="gap" role="img" aria-label={`${ratio} percent of market value`}><i className="a" style={{ width: `${ratio}%` }} /></div>
      <div className="kv"><span className="mu">Restricted marketing period, {days} days</span><strong>QAR {money(value)}</strong></div>
      <div className="kv"><span className="mu">Market value</span><strong>QAR {money(marketValue)}</strong></div>
      {quote && <p className="mu s">Shown as a disclosed special assumption. Page {quote.page}: “{quote.before}{quote.text}.”</p>}
    </section>
  );
}
