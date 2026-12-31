"use client";

import { useState } from "react";
import { FLOW, HIST, fmt, type Finding, type QuoteId, type Report } from "../data/canvas.ts";
import { docOf, quoteOf } from "../data/docs.ts";
import { BENCH, subjectRate } from "../data/insight.ts";
import { gapOf } from "./gap.ts";
import { st } from "./st.ts";
import { firmName } from "../data/names.ts";

export const hasFlow = (r: Report, f: Finding): boolean => !!f.flow || r.id + f.rule in FLOW;

/** The small drawing inside an open finding. */
export function FindingArt({ r, f, quote, onQuote }: { r: Report; f: Finding; quote: QuoteId | null; onQuote: (q: QuoteId) => void }): React.JSX.Element {
  const { id } = r, { rule } = f;
  const key = id + rule;
  const flow = f.flow ?? FLOW[key];
  // R3 has its own drawing for BM-01.
  const gap = key === "R3BM-01" ? null : gapOf(r, rule);
  return (
    <>
      {flow && (
        <div className="flow" role="group" aria-label="Recalculation steps">
          {flow.map(([op, label, value, unit, q], i) => {
            const on = !!q && quote === q;
            const cls = `nd${op === "=" ? " res" : ""}${on ? " on" : ""}`;
            const body = <><span className="mu s">{label}</span><strong>{value}</strong><span className="mu s">{unit}</span>{q && <span className="pt">Page {quoteOf(id, q)?.page}</span>}</>;
            const style = { animationDelay: `${i * 110}ms` };
            return [
              op && <span key={`${label}-op`} className="op">{op}</span>,
              q ? <button key={label} type="button" className={cls} style={style} aria-pressed={on} onClick={() => { onQuote(q); }}>{body}</button> : <div key={label} className={cls} style={style}>{body}</div>,
            ];
          })}
        </div>
      )}
      {gap && (
        <div>
          <p className="ro" style={{ justifyContent: "space-between", alignItems: "baseline", paddingBottom: 7 }}><strong style={st("font-size: 18px; line-height: 1; letter-spacing: -.04em")}>{gap.tip}</strong><span className="mu s">{gap.vs}</span></p>
          <div className={gap.cls} role="img" aria-label={gap.aria}><i className="a" style={{ width: gap.width }} /><i className="x" style={{ flex: "1 1 0" }} /></div>
          <p className="ro s" style={{ justifyContent: "space-between", paddingTop: 7 }}><span><span className="mu">{gap.k2}</span><br /><strong>{gap.v2}</strong></span><span style={{ textAlign: "right" }}><span className="mu">{gap.k1}</span><br /><strong>{gap.v1}</strong></span></p>
        </div>
      )}
      {key === "R1GV-01" && <Timeline />}
      {(key === "R3BM-01" || key === "R3BM-03") && <PeerRange start={rule === "BM-01" ? 0 : 1} />}
      {rule === "BM-04" && <Drift index={BENCH[id]?.index ?? 0} />}
    </>
  );
}

function Timeline(): React.JSX.Element {
  const [at, setAt] = useState(2);
  const pts = HIST.map(([date, day, value]) => ({ date, value, x: 12 + (day / 965) * 76, y: 92 - ((value - 6_800_000) / 850_000) * 64 }));
  const path = pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(" ");
  const cur = HIST[at];
  return (
    <>
      <div className="plot" role="group" aria-label="Valuations over time" style={{ height: 172 }}>
        <svg aria-hidden="true" width="100%" height="140" viewBox="0 0 100 100" preserveAspectRatio="none" style={{ display: "block", borderBottom: "1px solid var(--ctl)" }}><path d={`${path} L88 100 L12 100 Z`} fill="var(--g1)" opacity=".1" /><path d={path} fill="none" stroke="var(--g1)" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" /></svg>
        {pts.map((p, i) => {
          const pick = (): void => { setAt(i); };
          return [
            <span key={`${p.date}-v`} className="lab b" style={{ left: `${p.x}%`, top: p.y * 1.4 - 34 }} aria-hidden="true">{fmt(p.value)}</span>,
            <button key={p.date} type="button" className={at === i ? "dot on" : "dot"} style={{ left: `${p.x}%`, top: p.y * 1.4 }} aria-label={`${p.date}, ${firmName("V05")}, QAR ${fmt(p.value)}`} aria-pressed={at === i} onMouseEnter={pick} onFocus={pick} onClick={pick}><i /></button>,
            <span key={`${p.date}-d`} className="lab mu" style={{ left: `${p.x}%`, top: 148 }} aria-hidden="true">{p.date}</span>,
          ];
        })}
      </div>
      {cur && <p className="rd"><strong>QAR {fmt(cur[2])}</strong><span>{cur[0]}, {firmName("V05")}</span><span className="mu">{cur[3]}</span></p>}
    </>
  );
}

const px = (v: number): number => ((v - 14000) / 9000) * 100;
const span = (a: number, b: number): string => `left: ${px(a)}%; width: ${px(b) - px(a)}%; top: 46px; height: 36px`;
const TICKS: [string, number][] = [["P10", 14765], ["P25", 16168], ["Median", 17890], ["P75", 19795], ["P90", 21682]];

function PeerRange({ start }: { start: number }): React.JSX.Element {
  const [at, setAt] = useState(start);
  const PEER: [string, number, string][] = [["This report", Math.round(subjectRate("R3")), "P92, 24.0% above the median"], ...docOf("R3").comps.map((c, i): [string, number, string] => [`Comparable ${i + 1}`, c.rate, `P${BENCH["R3"]?.comps[i]}`])];
  const cur = PEER[at];
  return (
    <>
      <div className="plot" role="group" aria-label="Report rate and comparables against 148 peer sales" style={{ height: 142 }}>
        <span style={st(`position: absolute; top: 7px; right: ${100 - px(22183)}%; margin-right: 20px; font-size: 12px; font-weight: 700`)}>This report</span>
        <span className="band" style={st(`${span(14765, 21682)}; background: var(--h1)`)} />
        <span className="band" style={st(`${span(16168, 19795)}; background: var(--h2)`)} />
        <span className="band" style={st(`left: ${px(17890)}%; width: 3px; margin-left: -1px; top: 38px; height: 52px; background: var(--in)`)} />
        {TICKS.map(([k, v]) => <span key={k} className="lab" style={{ left: `${px(v)}%`, top: 98 }}>{k}<br /><span className="mu">{fmt(v)}</span></span>)}
        {PEER.map(([name, v, pos], i) => {
          const pick = (): void => { setAt(i); };
          return <button key={name} type="button" className={`dot${i ? "" : " dia"}${at === i ? " on" : ""}`} style={st(`left: ${px(v)}%; top: ${i ? 64 : 18}px${i ? "; width: 20px; margin-left: -10px" : ""}`)} aria-label={`${name}, QAR ${fmt(v)} per sqm, ${pos}`} aria-pressed={at === i} onMouseEnter={pick} onFocus={pick} onClick={pick}><i /></button>;
        })}
      </div>
      {cur && <p className="rd"><strong>{fmt(cur[1])}</strong><span>{cur[0]}</span><span className="mu">{cur[2]}</span></p>}
    </>
  );
}

function Drift({ index }: { index: number }): React.JSX.Element {
  const x = 50 + (index / 8) * 26.67, text = `−${Math.abs(index).toFixed(1)}%`; // index is negative here
  return (
    <div className="plot" role="img" aria-label={`Market index moved minus ${Math.abs(index).toFixed(1)} percent; the limit is 8 percent in either direction`} style={{ height: 92 }}>
      <span className="band" style={st("left: 23.33%; width: 53.34%; top: 30px; height: 28px; background: var(--off)")} />
      <span className="band" style={st(`left: ${x}%; width: ${50 - x}%; top: 36px; height: 16px; background: #B84E00`)} />
      <span className="band" style={st("left: 50%; width: 2px; top: 24px; height: 40px; background: var(--in)")} />
      <span className="lab b" style={st(`left: ${x}%; top: 6px`)}>{text}</span>
      <span className="lab mu" style={st("left: 23.33%; top: 68px")}>−8% limit</span>
      <span className="lab mu" style={st("left: 50%; top: 68px")}>No change</span>
      <span className="lab mu" style={st("left: 76.67%; top: 68px")}>+8% limit</span>
    </div>
  );
}
