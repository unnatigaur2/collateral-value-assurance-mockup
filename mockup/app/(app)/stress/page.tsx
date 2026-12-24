"use client";

import { useEffect, useState } from "react";
import { Figure, LimitNote, LoanFeed, LtvBadge } from "../../../components/loans.tsx";
import { useSession } from "../../../components/session.tsx";
import { Foot } from "../../../components/ui.tsx";
import { fmt } from "../../../data/canvas.ts";
import { LIMIT, SHOCK_NAME, excess, isOver, loansNow, millions, stress, sum } from "../../../data/loans.ts";

const SPAN: [number, number] = [40, 100]; // the scale of the chart, %
const x = (n: number): number => ((n - SPAN[0]) / (SPAN[1] - SPAN[0])) * 100;

export default function StressTest(): React.JSX.Element {
  const { activity, record } = useSession();
  const [on, setOn] = useState(false);
  useEffect(() => { record("Access", "Viewed stress test", "Portfolio"); }, [record]);
  const all = stress(loansNow(activity.decisions)), hit = all.filter((s) => s.hit).sort((a, b) => b.after - a.after);
  const newly = all.filter((s) => s.newly), before = all.filter((s) => isOver(s.before)), after = all.filter((s) => isOver(s.after));
  const firm = [...new Set(newly.map((s) => s.loan.firm))].map((f) => [f, newly.filter((s) => s.loan.firm === f).length] as const).sort((a, b) => b[1] - a[1])[0];
  return (
    <main className="main fade">
      <header className="ro" style={{ alignItems: "flex-end" }}>
        <div><h1 className="h1">Stress test</h1><p className="mu" style={{ fontSize: 17, marginTop: 8 }}>What happens to the loans if property prices fall?</p></div>
        {on && <button type="button" className="btn end" onClick={() => { setOn(false); }}>Back to today</button>}
      </header>
      <LoanFeed />
      <section className="dk ro" style={{ padding: "22px 26px", gap: 20 }}>
        <div style={{ flex: "1 1 340px" }} aria-live="polite">
          <p style={{ fontSize: 30, lineHeight: 1.1, letterSpacing: "-.035em", fontWeight: 700 }}>{on ? `${newly.length} more loans go over the limit` : SHOCK_NAME}</p>
          <p className="mu" style={{ marginTop: 6 }}>{on ? `${SHOCK_NAME}.${firm ? ` ${firm[1]} of the ${newly.length} properties were last valued by Valuer ${firm[0]}.` : ""}` : `${hit.length} of the ${all.length} sample loans are on these apartments. All other values stay the same.`}</p>
        </div>
        {!on && <button type="button" className="btn lime" onClick={() => { setOn(true); record("Change", "Ran stress test", "Portfolio"); }}>Run stress test</button>}
      </section>
      <div className="tiles" style={{ gridTemplateColumns: "repeat(4, minmax(0, 1fr))" }}>
        <Figure look={on ? "" : "ink"} name="Over the limit today" value={String(before.length)} note={`of ${all.length} loans`} />
        <Figure look={on ? "ink" : "gy"} name="Over the limit after" value={on ? String(after.length) : "—"} note={on ? `of ${all.length} loans` : "run the test"} />
        <Figure look="li" name="Loans newly over" value={on ? `QAR ${millions(sum(newly.map((s) => s.loan.owed)))}` : "—"} note="outstanding on these loans" />
        <Figure look="gy" name="Above the limit" value={on ? `QAR ${millions(sum(after.map(excess)))}` : "—"} note={`the part of all loans over ${LIMIT}%`} />
      </div>
      <section className="pn" style={{ padding: "18px 10px" }} aria-label="Loans in the stress test">
        <h2 style={{ padding: "0 12px 8px" }}>The {hit.length} apartment loans in The Pearl and Lusail</h2>
        <div style={{ overflowX: "auto" }}>
          <table className="tb" style={{ minWidth: 860 }}>
            <thead><tr><th scope="col">Loan</th><th scope="col">Property</th><th scope="col">Valuer</th><th scope="col" className="n">Loan, QAR</th><th scope="col" className="n">{on ? "Value after, QAR" : "Value today, QAR"}</th><th scope="col">Today</th><th scope="col" style={{ width: "24%" }}><span className="sr">Loan-to-value on a scale; the line is the {LIMIT}% limit</span></th><th scope="col">After</th></tr></thead>
            <tbody>
              {hit.map((s) => (
                <tr key={s.loan.ref} className={on && s.newly ? "on" : ""}>
                  <th scope="row" style={{ whiteSpace: "nowrap" }}>{s.loan.ref}</th><td>{s.loan.type}, {s.loan.district}{s.loan.report && s.loan.report !== "R1" ? ` (report ${s.loan.report})` : ""}</td><td>{s.loan.firm}</td><td className="n">{fmt(s.loan.owed)}</td><td className="n">{fmt(Math.round(on ? s.value : s.loan.value))}</td>
                  <td><LtvBadge n={s.before} /></td>
                  <td><div className={on && isOver(s.after) ? "mt o" : "mt"} aria-hidden="true"><i style={{ width: `${Math.min(100, x(on ? s.after : s.before))}%`, transition: "width 420ms ease" }} /><u style={{ left: `${x(LIMIT)}%` }} /></div></td>
                  <td>{on ? <LtvBadge n={s.after} /> : <span className="mu">—</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ padding: "10px 12px 0" }}><LimitNote /><p className="mu s">Bars run from {SPAN[0]}% to {SPAN[1]}%. The line marks the limit.</p></div>
      </section>
      <Foot />
    </main>
  );
}
