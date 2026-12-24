"use client";

import { useState } from "react";
import { money, signed } from "../data/calc.ts";
import { NA, fmt, type Report } from "../data/canvas.ts";
import { docOf } from "../data/docs.ts";
import { BENCH, deviation, medianOf, salesOf, subjectRate, type Benchmark as Data } from "../data/insight.ts";
import { st } from "./st.ts";
import { Badge, Message, SeverityBadge } from "./ui.tsx";

export function Benchmark({ r }: { r: Report }): React.JSX.Element {
  const data = BENCH[r.id];
  if (!data) return <Message badge={<SeverityBadge sev="info" text="BM-NA info" />} title="Not applicable to this property" text={NA.replace("Not applicable: income", "Income")} />;
  return <Distribution r={r} data={data} />;
}

const BANDS: [number, number, string, string][] = [[0, 0.8, "--redb", "Over 20% below"], [0.8, 0.9, "--ambb", "10–20% below"], [0.9, 1.1, "--mint", "Within 10% of the median"], [1.1, 1.2, "--ambb", "10–20% above"], [1.2, 9, "--redb", "Over 20% above"]];

function Distribution({ r, data }: { r: Report; data: Data }): React.JSX.Element {
  const { facts, comps: compared } = docOf(r.id);
  const [pick, setPick] = useState<["report" | "comp" | "sale", number]>(["report", 0]);
  const [comps, setComps] = useState(true);
  const [bands, setBands] = useState(true);

  const median = medianOf(data), rate = Math.round(subjectRate(r.id)), dev = deviation(r.id);
  const high = Math.abs(dev) > 10;
  const headline = `${Math.abs(dev).toFixed(1)}% ${dev < 0 ? "below" : "above"} the median`;
  // The scale runs from about 30% below to 36% above the median, as on the Version 2 board.
  const from = median * 0.7043, width = median * 0.6596;
  const x = (n: number): number => Math.max(0, Math.min(100, ((n - from) / width) * 100));
  const stack: Record<number, number> = {};
  const dots = salesOf(data).map((s) => {
    const column = Math.floor(x(s.rate) / 2.5);
    stack[column] = (stack[column] ?? 0) + 1;
    return { ...s, left: (column + 0.5) * 2.5, up: stack[column] };
  });
  const [kind, at] = pick;
  const sale = dots[at], comp = compared[at];
  const shown = kind === "sale" && sale ? [fmt(sale.rate), `Peer sale ${at + 1} of ${data.n}`, `about P${sale.p}, illustrative`]
    : kind === "comp" && comp ? [fmt(comp.rate), `Comparable ${at + 1}`, `P${data.comps[at]}`]
    : [fmt(rate), "This report", `P${data.at}, ${headline}`];
  const onComp = (i: number): boolean => kind === "comp" && at === i;
  const [, p10, p25, , p75, p90] = data.points;
  const ticks: [string, number][] = [["P10", p10], ["P25", p25], ["Median", median], ["P75", p75], ["P90", p90]];

  return (
    <div className="fade co">
      <section className="pn co" aria-label="Rate distribution">
        <div className="ro" style={{ alignItems: "flex-end" }}>
          <div><p style={st("font-size: 50px; line-height: 1; letter-spacing: -.045em; font-weight: 700")}>{headline}</p><p className="mu" style={{ fontSize: 17, marginTop: 8 }}>Independent market evidence (simulated feed). Reference range, not a valuation</p></div>
          <span className="feed end">Simulated feed — MoJ bulletin format</span>
        </div>
        <div className="plot" role="group" aria-label={`${data.n} peer sales by rate`} style={{ height: 306 }}>
          {bands && BANDS.map(([a, b, colour, name]) => {
            const left = x(a * median), right = x(b * median);
            return [
              <span key={name} className="band" style={st(`left: ${left}%; width: ${right - left}%; top: 26px; height: 224px; border-radius: 0; background: var(${colour})`)} />,
              <span key={`${name}-label`} className="lab s" style={st(`left: ${(left + right) / 2}%; top: 2px; font-size: 14px; font-weight: 600`)}>{name}</span>,
            ];
          })}
          {dots.map((d, i) => <span key={i} className={kind === "sale" && at === i ? "ps on" : "ps"} style={st(`left: ${d.left}%; width: 17px; height: 17px; margin-left: -8px; top: ${250 - d.up * 19}px`)} onMouseEnter={() => { setPick(["sale", i]); }} />)}
          <span className="band" style={st(`left: ${x(median)}%; width: 2px; top: 44px; height: 206px; background: var(--in)`)} />
          <span className="band" style={st(`left: ${x(rate)}%; width: 4px; margin-left: -2px; top: 96px; height: 154px; background: ${high ? "#A61B12" : "#DFB642"}`)} />
          <span className="lab" style={st(`left: ${x(rate)}%; top: 42px; padding: 2px 12px; border-radius: 10px; background: #001940; color: #FFFFFF`)}><strong style={{ fontSize: 19 }}>{fmt(rate)}</strong><br />This report, P{data.at}</span>
          <span className="band" style={st("left: 0; right: 0; top: 250px; height: 1px; background: var(--ctl)")} />
          {ticks.map(([k, v]) => <span key={k} className="lab" style={{ left: `${x(v)}%`, top: 268 }}><strong>{k}</strong><br /><span className="mu">{fmt(v)}</span></span>)}
          {comps && compared.map((c, i) => {
            const go = (): void => { setPick(["comp", i]); };
            return <button key={c.ref} type="button" className={`dot dia${onComp(i) ? " on" : ""}`} style={st(`left: ${x(c.rate)}%; top: 251px; width: 24px; margin-left: -12px`)} aria-label={`Comparable ${i + 1}, ${fmt(c.rate)}, P${data.comps[i]}`} aria-pressed={onComp(i)} onMouseEnter={go} onFocus={go} onClick={go}><i /></button>;
          })}
        </div>
        <div className="ro" style={{ gap: 14 }}>
          <p className="rd" style={{ flex: "0 1 390px" }} aria-live="polite"><strong>{shown[0]}</strong><span>{shown[1]}</span><span className="mu">{shown[2]}</span></p>
          <label style={{ flex: "1 1 200px" }}><span className="s mu">Explore peer sales, low to high</span><input type="range" min="1" max={data.n} value={kind === "sale" ? at + 1 : data.n / 2} onChange={(e) => { setPick(["sale", Number(e.target.value) - 1]); }} /></label>
          <button type="button" className="btn" aria-pressed={comps} onClick={() => { setComps(!comps); if (kind === "comp") setPick(["report", 0]); }}>{comps ? "Hide comparables" : "Show comparables"}</button>
          <button type="button" className="btn" aria-pressed={bands} onClick={() => { setBands(!bands); }}>{bands ? "Hide bands" : "Show bands"}</button>
        </div>
        <p className="mu s">● one peer sale, ◆ comparable quoted in the report. QAR per sqm, {facts.basis} basis. The dots are illustrative and follow the percentiles shown.</p>
      </section>
      <div className="two">
        <section className="pn" style={{ padding: "18px 10px 8px" }}>
          <h2 style={{ padding: "0 12px 8px" }}>Comparables in the report</h2>
          <div style={{ overflowX: "auto" }}>
            <table className="tb" style={{ minWidth: 600 }}>
              <thead><tr><th scope="col">Reference</th><th scope="col">Date</th><th scope="col" className="n">Area, sqm</th><th scope="col" className="n">Rate</th><th scope="col" className="n">Position</th><th scope="col">Match</th></tr></thead>
              <tbody>
                {compared.map((c, i) => (
                  <tr key={c.ref} className={onComp(i) ? "go on" : "go"} onClick={() => { setComps(true); setPick(["comp", i]); }}>
                    <th scope="row">{c.ref}</th><td>{c.date}</td><td className="n">{money(c.area)}</td><td className="n">{fmt(c.rate)}</td><td className="n">P{data.comps[i]}</td>
                    <td>{data.unverified?.includes(c.ref) ? <SeverityBadge sev="amber" text="Unverified, BM-02" /> : <Badge kind="ok" icon="✓">Verified</Badge>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section className="pn">
          <div className="ro"><h2>How sure is this?</h2><span className="end"><Badge kind="ok" icon="✓">High confidence</Badge></span></div>
          <div style={{ paddingTop: 8 }}>
            {[["Peer sales", String(data.n)], ["Period", `12 months to ${facts.valued}`], ["Area basis", facts.basis === "unit" ? "Unit" : "Plot"], ["Index since comparables", Number.isNaN(data.index) ? "Not checked" : signed(data.index, 1)], ["Lineage", data.lineage]].map(([k, v]) => <div key={k} className="kv"><span className="mu">{k}</span><strong>{v}</strong></div>)}
          </div>
        </section>
      </div>
    </div>
  );
}
