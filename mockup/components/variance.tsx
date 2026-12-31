"use client";

import { useState } from "react";
import { daysBetween, signed } from "../data/calc.ts";
import { firmName, fmt, type Report, type Severity } from "../data/canvas.ts";
import { INDEX_SINCE_PREVIOUS, changePct, historyOf, type Valuation } from "../data/insight.ts";
import { st } from "./st.ts";
import { Badge, SeverityBadge } from "./ui.tsx";

const HEIGHT = 236;
const nice = (n: number): number => { const step = 10 ** Math.floor(Math.log10(n)) / 10; return Math.floor(n / step) * step; };

export function Variance({ r }: { r: Report }): React.JSX.Element {
  const list = historyOf(r.id), last = list.length - 1;
  const own = list[last]!, first = list[0]!;
  const second = list.find((v) => v.label === "Second valuation"), previous = list.find((v) => v.label === "Previous valuation");
  const [at, setAt] = useState(list.indexOf(second ?? previous ?? first));
  const chosen = list[at] ?? first;

  const values = list.map((v) => v.value), top = Math.max(...values), min = nice(Math.min(...values) * 0.94), max = top + (top - min) * 0.2;
  const span = daysBetween(first.date, own.date);
  const pts = list.map((v) => ({ ...v, x: 11 + (daysBetween(first.date, v.date) / span) * 78, y: 92 - ((v.value - min) / (max - min)) * 76 }));
  const me = pts[last]!, other = pts[at] ?? me;
  const tip = signed(changePct(chosen.value, own.value), 1);
  const [upper, lower] = me.y < other.y ? [me.y, other.y] : [other.y, me.y];
  // The second valuation is close in time, so its labels move out of the way.
  const close = (v: Valuation): boolean => v.label === "Second valuation";
  // Under the lower of the two points there is room for a label; the difference is written beside them.
  const below = (v: Valuation, i: number): boolean => close(v) || (i === last && me.y > other.y);

  return (
    <div className="fade two">
      <section className="pn co" aria-label="Valuations over time">
        <div><p style={st("font-size: 26px; line-height: 1; letter-spacing: -.045em; font-weight: 700")}>{tip}</p><p className="mu" style={{ fontSize: 14, marginTop: 8 }}>This report against the {chosen.label.toLowerCase()}, {chosen.date}</p></div>
        <div className="plot" role="group" aria-label="Valuations over time" style={{ height: 300 }}>
          <svg aria-hidden="true" width="100%" height={HEIGHT} viewBox="0 0 100 100" preserveAspectRatio="none" style={{ display: "block", borderBottom: "1px solid var(--ctl)" }}><path d={pts.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join(" ")} fill="none" stroke="var(--h2)" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" /></svg>
          <span className="band" style={st(`left: ${me.x}%; margin-left: 17px; width: 4px; top: ${upper * 2.36}px; height: ${(lower - upper) * 2.36}px; background: repeating-linear-gradient(0deg, #A61B12 0 5px, transparent 5px 8px); border-radius: 0`)} />
          <strong style={st(`position: absolute; color: var(--red); left: ${me.x}%; margin-left: 26px; top: ${(upper + lower) * 1.18 - 11}px`)}>{tip}</strong>
          {pts.map((p, i) => [
            <span key={`${p.date}-v`} className="lab" aria-hidden="true" style={{ left: `${p.x}%`, top: p.y * 2.36 + (below(p, i) ? 14 : -58), transform: close(p) ? "translateX(-85%)" : undefined }}><strong style={{ fontSize: 14 }}>{fmt(p.value)}</strong><br /><span className="mu">{firmName(p.firm)}</span></span>,
            <button key={p.date} type="button" className={`dot${i === last ? " dia" : ""}${at === i ? " on" : ""}`} style={{ left: `${p.x}%`, top: p.y * 2.36 }} aria-label={`${p.label}, ${p.date}, QAR ${fmt(p.value)}, ${firmName(p.firm)}`} aria-pressed={at === i} onClick={() => { if (i !== last) setAt(i); }}><i /></button>,
            <span key={`${p.date}-d`} className="lab" aria-hidden="true" style={{ left: `${p.x}%`, top: 246, transform: close(p) ? "translateX(-88%)" : second && i === last ? "translateX(-42%)" : undefined }}><strong>{p.label}</strong><br /><span className="mu">{p.date}</span></span>,
          ])}
        </div>
        <div className="ro"><p className="mu s">QAR. The vertical scale starts at {fmt(min)}.</p><span className="feed end">Simulated feed — collateral system format</span></div>
        <div style={{ overflowX: "auto" }}>
          <table className="tb" style={{ minWidth: 520 }}>
            <thead><tr><th scope="col">Valuation</th><th scope="col">Approach / method</th><th scope="col">Rate and basis</th><th scope="col" className="n">Value, QAR</th></tr></thead>
            <tbody>{list.map((v, i) => <tr key={v.date} className={i === last ? "" : `go${at === i ? " on" : ""}`} onClick={() => { if (i !== last) setAt(i); }}><th scope="row">{v.label}</th><td>{v.method}</td><td>{v.rate}</td><td className="n">{fmt(v.value)}.00</td></tr>)}</tbody>
          </table>
        </div>
      </section>
      <div className="co">
        {second && <SecondValuation change={changePct(second.value, own.value)} />}
        {previous && <PreviousValuation change={changePct(previous.value, own.value)} since={previous.date} index={INDEX_SINCE_PREVIOUS[r.id]} skipped={r.own?.skipped.find(([rule]) => rule === "VR-01")?.[2]} />}
        {!second && <Rule badge={<Badge kind="no" icon="–">Not applicable</Badge>} title="VR-02 Second valuation" text="There is no second valuation of this property in the collateral system." />}
      </div>
    </div>
  );
}

function Rule({ badge, title, text, children }: { badge: React.ReactNode; title: string; text: string; children?: React.ReactNode }): React.JSX.Element {
  return <section className="pn co" style={{ gap: 10 }}><span>{badge}</span><h2>{title}</h2><p>{text}</p>{children}</section>;
}
const verdict = (sev: Severity | null): React.JSX.Element => (sev ? <SeverityBadge sev={sev} /> : <Badge kind="ok" icon="✓">No finding</Badge>);

/** VR-02, FR-5-2: above 10% amber, above 20% red. */
function SecondValuation({ change }: { change: number }): React.JSX.Element {
  const size = Math.abs(change);
  return (
    <Rule badge={verdict(size > 20 ? "red" : size > 10 ? "amber" : null)} title="VR-02 Second valuation" text={`This report is ${size.toFixed(1)}% ${change < 0 ? "below" : "above"} the second valuation.`}>
      <div style={{ padding: "6px 0 30px" }}>
        <div className="mt" role="img" aria-label={`${size.toFixed(1)} percent on a scale to 25 percent; medium above 10, high above 20`} style={{ background: "linear-gradient(90deg, var(--off) 0 40%, var(--ambb) 40% 80%, var(--redb) 80%)" }}>
          <u style={{ left: `${Math.min(100, size * 4)}%` }} /><span className="lab" style={{ left: "40%", top: 25 }}>10%</span><span className="lab" style={{ left: "80%", top: 25 }}>20%</span>
        </div>
      </div>
      <p className="mu s">Above 10% is medium, above 20% is high. Flagged for reviewer decision.</p>
    </Rule>
  );
}

const moved = (n: number): string => `${n < 0 ? "fell" : "rose"} ${Math.abs(n).toFixed(1)}%`;

/** VR-01, FR-5-1: more than 10 points away from the district index is amber. */
function PreviousValuation({ change, since, index, skipped }: { change: number; since: string; index: number | undefined; skipped?: string }): React.JSX.Element {
  const title = "VR-01 Previous valuation";
  if (skipped) return <Rule badge={<Badge kind="no" icon="–">Not checked</Badge>} title={title} text={`${skipped}.`} />;
  if (index === undefined) return <Rule badge={<Badge kind="no" icon="–">Not applicable</Badge>} title={title} text="There is no market index comparison for this property type." />;
  const apart = Math.abs(change - index);
  return (
    <Rule badge={verdict(apart > 10 ? "amber" : null)} title={title} text={`The value ${moved(change)} since ${since}. The district index ${moved(index)} in the same period.`}>
      <p className="mu s">{apart.toFixed(1)} percentage points apart. The limit is 10 in either direction.</p>
    </Rule>
  );
}
