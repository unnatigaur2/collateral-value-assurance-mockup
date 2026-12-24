"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Figure, LimitNote, LoanFeed, LtvBadge } from "../../../components/loans.tsx";
import { useSession } from "../../../components/session.tsx";
import { Foot } from "../../../components/ui.tsx";
import { fmt } from "../../../data/canvas.ts";
import { LIMIT, NEAR, isNear, isOld, isOver, loansNow, ltv, millions, pct, sum } from "../../../data/loans.ts";

export default function Portfolio(): React.JSX.Element {
  const router = useRouter();
  const { activity, record } = useSession();
  useEffect(() => { record("Access", "Viewed portfolio", "Portfolio"); }, [record]);
  const loans = loansNow(activity.decisions), total = sum(loans.map((l) => l.value));
  const rows = loans.map((l) => ({ ...l, n: ltv(l.owed, l.value) })).sort((a, b) => b.n - a.n);
  const over = rows.filter((l) => isOver(l.n)), near = rows.filter((l) => isNear(l.n)), old = loans.filter((l) => isOld(l.valued));
  const districts = [...new Set(loans.map((l) => l.district))].map((name) => ({ name, value: sum(loans.filter((l) => l.district === name).map((l) => l.value)), count: loans.filter((l) => l.district === name).length })).sort((a, b) => b.value - a.value);
  const top = districts[0]?.value ?? 1;
  return (
    <main className="main fade">
      <header className="ro" style={{ alignItems: "flex-end" }}>
        <div><h1 className="h1">Portfolio</h1><p className="mu" style={{ fontSize: 17, marginTop: 8 }}>A sample of {loans.length} loans, each secured by one property.</p></div>
        <button type="button" className="btn main1 end" onClick={() => { router.push("/stress"); }}>Run a stress test</button>
      </header>
      <LoanFeed />
      <div className="tiles">
        <Figure look="ink" name="Total property value" value={`QAR ${millions(total)}`} note={`${loans.length} properties, QAR ${millions(sum(loans.map((l) => l.owed)))} of loans`} />
        <Figure name="Older than 12 months" value={String(old.length)} note="valuations" />
        <Figure look="li" name={`Within ${NEAR} points of the limit`} value={String(near.length)} note={`loans at ${LIMIT - NEAR}% to ${LIMIT}%`} />
        <Figure look="gy" name="Over the limit" value={String(over.length)} note={`loan${over.length === 1 ? "" : "s"} above ${LIMIT}%`} />
      </div>
      <div className="two">
        <section className="pn" style={{ padding: "18px 10px" }} aria-label="Loans closest to the limit">
          <div className="ro" style={{ padding: "0 12px 8px" }}><h2>Loans over or close to the limit</h2><button type="button" className="lnk end" onClick={() => { router.push("/revaluation"); }}>Open the revaluation list</button></div>
          <div style={{ overflowX: "auto" }}>
            <table className="tb" style={{ minWidth: 560 }}>
              <thead><tr><th scope="col">Loan</th><th scope="col">Property</th><th scope="col">Valuer</th><th scope="col" className="n">Loan, QAR</th><th scope="col" className="n">Value, QAR</th><th scope="col">Loan-to-value</th></tr></thead>
              <tbody>{[...over, ...near].map((l) => <tr key={l.ref}><th scope="row" style={{ whiteSpace: "nowrap" }}>{l.ref}</th><td>{l.type}, {l.district}</td><td>{l.firm}</td><td className="n">{fmt(l.owed)}</td><td className="n">{fmt(l.value)}</td><td><LtvBadge n={l.n} /></td></tr>)}</tbody>
            </table>
          </div>
          <div style={{ padding: "10px 12px 0" }}><LimitNote /></div>
        </section>
        <section className="pn" aria-label="Value by district">
          <h2>Value by district</h2>
          {districts.map((d) => (
            <div key={d.name} style={{ display: "grid", gridTemplateColumns: "112px minmax(0,1fr) 62px", gap: 12, alignItems: "center", paddingTop: 13 }}>
              <span><strong>{d.name}</strong><br /><span className="mu s">{d.count} loan{d.count === 1 ? "" : "s"}</span></span>
              <div className="mt" role="img" aria-label={`QAR ${millions(d.value)}, ${pct((d.value / total) * 100)} of the total`}><i style={{ width: `${(d.value / top) * 100}%` }} /></div>
              <strong style={{ textAlign: "right" }}>{millions(d.value)}</strong>
            </div>
          ))}
          <p className="mu s" style={{ paddingTop: 12 }}>QAR. Together QAR {millions(total)}.</p>
        </section>
      </div>
      <Foot />
    </main>
  );
}
