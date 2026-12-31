"use client";

import { useEffect } from "react";
import { money } from "../data/calc.ts";
import type { Report } from "../data/canvas.ts";
import { detailsOf, groupOf } from "../data/borrowers.ts";
import { docOf } from "../data/docs.ts";
import { TODAY, isNear, isOver, loanOf, loansNow, ltv, pct } from "../data/loans.ts";
import { Figure, LimitNote, LoanFeed, LtvBadge } from "./loans.tsx";
import { useSession } from "./session.tsx";
import { firmName } from "../data/names.ts";

function Rows({ title, rows }: { title: string; rows: [string, string][] }): React.JSX.Element {
  return (
    <section className="pn" aria-label={title}>
      <h2 style={{ paddingBottom: 8 }}>{title}</h2>
      {rows.map(([name, value]) => <div key={name} className="kv"><span>{name}</span><strong>{value}</strong></div>)}
    </section>
  );
}

/** The Loan tab: the loan the report's property secures, and who borrowed it. View only. */
export function LoanTab({ r }: { r: Report }): React.JSX.Element {
  const { activity, recordReport } = useSession();
  useEffect(() => { recordReport("Viewed loan details", r.id); }, [r.id, recordReport]);
  const loans = loansNow(activity.decisions), loan = loanOf(r, loans);
  if (!loan) return <section className="pn"><p>No loan found for this property.</p></section>;
  const d = detailsOf(loan), others = groupOf(loan, loans), share = ltv(loan.owed, loan.value), plot = docOf(r.id).facts.plot;
  return (
    <div className="co">
      <LoanFeed />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 14 }}>
        <Figure name="Outstanding amount" value={`QAR ${money(loan.owed)}`} note={`As of ${TODAY}`} />
        <Figure name="Current accepted value" value={`QAR ${money(loan.value)}`} note={`Valuation of ${loan.valued}, ${firmName(loan.firm)}`} />
        <Figure name="Loan-to-value" value={pct(share)} note={isOver(share) ? "▲ Over the limit" : isNear(share) ? "◆ Close to the limit" : "✓ Within the limit"} />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 14, alignItems: "start" }}>
        <Rows title="Loan" rows={[["Loan reference", loan.ref], ["Purpose", d.purpose], ["Start date", d.start], ["Original amount", `QAR ${money(d.original)}`], ["Figures as of", TODAY]]} />
        <Rows title="Property" rows={[["Type", loan.type], ["District", loan.district], ...(plot ? [["Plot number", plot] satisfies [string, string]] : [])]} />
        <Rows title="Borrower" rows={[["Borrower reference", d.borrower], ["Category", d.category]]} />
      </div>
      <section className="pn" aria-label="Borrower group" style={{ overflowX: "auto" }}>
        <h2>Borrower group</h2>
        <p className="mu" style={{ margin: "4px 0 10px" }}>{d.group}</p>
        {!others.length ? <p className="mu s">No other sample loans in this group.</p> : (
          <table className="tb">
            <thead><tr><th scope="col">Loan</th><th scope="col">Property</th><th scope="col" className="n">Value, QAR</th><th scope="col" className="n">Outstanding, QAR</th><th scope="col">Loan-to-value</th></tr></thead>
            <tbody>{others.map((o) => <tr key={o.ref}><th scope="row">{o.ref}</th><td>{o.type}, {o.district}</td><td className="n">{money(o.value)}</td><td className="n">{money(o.owed)}</td><td><LtvBadge n={ltv(o.owed, o.value)} /></td></tr>)}</tbody>
          </table>
        )}
      </section>
      <LimitNote />
    </div>
  );
}
