"use client";

import { useState } from "react";
import { money } from "../data/calc.ts";
import { HIST, firmName, fmt, type Report } from "../data/canvas.ts";
import { DUAL_THRESHOLD, EXPOSURE, MAX_SAME_FIRM, historyOf, sameFirmRun } from "../data/insight.ts";
import { useSession } from "./session.tsx";
import { st } from "./st.ts";
import { Badge, SeverityBadge } from "./ui.tsx";

const COUNT = ["", "one valuation", "two times in a row", "three times in a row"];

export function Governance({ r }: { r: Report }): React.JSX.Element {
  const rotation = r.f.some((f) => f.rule === "GV-01");
  return (
    <div className="fade co">
      {rotation && <Rotation r={r} flagged />}
      {r.f.some((f) => f.rule === "CK-10") && (
        <section className="pn co" style={{ gap: 8 }}>
          <div className="ro"><SeverityBadge sev="red" /><h2>CK-10 Firm not on the panel at report date</h2><span className="feed end">Simulated feed — panel register format</span></div>
          <p>{firmName(r.v)}’s panel status had expired by the report date.</p>
        </section>
      )}
      <DualValuation r={r} />
      {!rotation && <Rotation r={r} flagged={false} />}
    </div>
  );
}

function Rotation({ r, flagged }: { r: Report; flagged: boolean }): React.JSX.Element {
  const { wide } = useSession();
  const run = sameFirmRun(r.id);
  const [at, setAt] = useState(run.length - 1);
  return (
    <section className="pn co" aria-label="Rotation">
      <div className="ro">{flagged ? <SeverityBadge sev="amber" /> : <Badge kind="ok" icon="✓">No finding</Badge>}<h2>GV-01 Rotation</h2><span className="feed end">Simulated feed — collateral system format</span></div>
      <p style={st("font-size: 21px; line-height: 1.05; letter-spacing: -.04em; font-weight: 700")}>{firmName(r.v)}, {COUNT[run.length]}</p>
      <div style={{ display: "grid", gridTemplateColumns: wide ? "repeat(3, 1fr)" : "minmax(0, 1fr)", gap: 12 }}>
        {run.map((v, i) => {
          const own = i === run.length - 1;
          const source = own ? "This report (uploaded)" : HIST.find(([date, , value]) => date === v.date && value === v.value)?.[3] ?? "Collateral system, current";
          return (
            <button key={v.date} type="button" className={`tile ${own ? "ink" : i ? "li" : ""}${at === i ? " on" : ""}`} style={{ minHeight: 172, gap: 4, animation: "rise 360ms ease both", animationDelay: `${i * 130}ms` }} aria-pressed={at === i} onClick={() => { setAt(i); }}>
              <span className="b" style={st("font-size: 24px; line-height: 1; letter-spacing: -.04em")}>{i + 1}</span><strong style={{ fontSize: 16 }}>QAR {fmt(v.value)}</strong><span className="b">{v.date}</span><span className="mu s">{firmName(v.firm)}. {source}</span>
            </button>
          );
        })}
      </div>
      <p>The limit is {MAX_SAME_FIRM} consecutive valuations. <span className="mu">Placeholder — to be set by bank policy.</span></p>
    </section>
  );
}

function DualValuation({ r }: { r: Report }): React.JSX.Element {
  const exposure = EXPOSURE[r.id] ?? 0, over = exposure > DUAL_THRESHOLD;
  const second = historyOf(r.id).find((v) => v.label === "Second valuation");
  const text = !over ? "Exposure is below the threshold, so no second valuation is needed."
    : second ? `Exposure is above the threshold. ${firmName(second.firm)} made a second valuation on ${second.date}, within the last 12 months.`
    : "Exposure is above the threshold and there is no second valuation in the last 12 months.";
  const flagged = over && !second;
  return (
    <section className="pn co" aria-label="Dual valuation">
      <div className="ro">{flagged ? <SeverityBadge sev="amber" /> : <Badge kind="ok" icon="✓">No finding</Badge>}<h2>GV-03 Dual valuation</h2><span className="feed end">Simulated feed — collateral system format</span></div>
      <div className="ro" style={{ alignItems: "baseline" }}><strong style={st("font-size: 21px; letter-spacing: -.04em; line-height: 1.05")}>{money(exposure)}</strong><span className="mu" style={{ fontSize: 14 }}>exposure, QAR</span></div>
      <div style={{ padding: "8px 0 34px" }}>
        <div className={flagged ? "mt o" : "mt"} role="img" aria-label={`Exposure ${exposure / 1e6} million against a threshold of ${DUAL_THRESHOLD / 1e6} million`}><i style={{ width: `${Math.min(100, (exposure / DUAL_THRESHOLD) * 80)}%` }} /><u style={{ left: "80%" }} /><span className="lab" style={{ left: "80%", top: 27 }}><strong>{fmt(DUAL_THRESHOLD)}</strong> threshold</span></div>
      </div>
      <p>{text} <span className="mu">Threshold: Placeholder — to be set by bank policy.</span></p>
    </section>
  );
}
