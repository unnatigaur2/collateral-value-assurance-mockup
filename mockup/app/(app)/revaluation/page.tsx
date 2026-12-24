"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LimitNote, LoanFeed } from "../../../components/loans.tsx";
import { useSession } from "../../../components/session.tsx";
import { Foot, Seg } from "../../../components/ui.tsx";
import { shownReports } from "../../../data/activity.ts";
import { firmName, fmt } from "../../../data/canvas.ts";
import { decisionOf } from "../../../data/decisions.ts";
import { REASONS, loanOf, loansNow, millions, reasonsOf, sum, type Reason } from "../../../data/loans.ts";

export default function Revaluation(): React.JSX.Element {
  const router = useRouter();
  const { activity, record } = useSession();
  const [pick, setPick] = useState<"all" | Reason>("all");
  useEffect(() => { record("Access", "Viewed revaluation list", "Portfolio"); }, [record]);
  const loans = loansNow(activity.decisions), reports = shownReports(activity).filter((r) => !r.busy && !["approved", "returned"].includes(decisionOf(activity, r.id).status));
  const due = loans.map((loan) => ({ loan, why: reasonsOf(loan) })).filter((d) => d.why.length).sort((a, b) => b.why.length - a.why.length || b.loan.owed - a.loan.owed);
  const has = (d: (typeof due)[number], k: Reason): boolean => d.why.some((w) => w.reason === k);
  const rows = due.filter((d) => pick === "all" || has(d, pick));
  const keys = Object.keys(REASONS) as Reason[];
  return (
    <main className="main fade">
      <header><h1 className="h1">Revaluation list</h1><p className="mu" style={{ fontSize: 17, marginTop: 8 }}>{due.length} of {loans.length} sample properties should be valued again. Their loans total QAR {millions(sum(due.map((d) => d.loan.owed)))}.</p></header>
      <LoanFeed />
      <section className="pn" style={{ padding: "14px 10px" }}>
        <div style={{ padding: "0 12px 10px" }}><Seg<"all" | Reason> label="Reason" value={pick} options={[["all", `All ${due.length}`], ...keys.map((k): [Reason, string] => [k, `${REASONS[k]} ${due.filter((d) => has(d, k)).length}`])]} onPick={setPick} /></div>
        <div style={{ overflowX: "auto" }}>
          <table className="tb" style={{ minWidth: 860 }}>
            <thead><tr><th scope="col">Loan</th><th scope="col">Property</th><th scope="col">Last valued by</th><th scope="col" className="n">Loan, QAR</th><th scope="col">Why</th><th scope="col">New report</th></tr></thead>
            <tbody>
              {rows.map(({ loan, why }) => {
                const next = reports.find((r) => loanOf(r, loans)?.ref === loan.ref);
                return (
                  <tr key={loan.ref}>
                    <th scope="row" style={{ whiteSpace: "nowrap" }}>{loan.ref}</th><td>{loan.type}, {loan.district}</td><td>{firmName(loan.firm)}</td><td className="n">{fmt(loan.owed)}</td>
                    <td>{why.map((w) => <span key={w.reason} style={{ display: "block" }}>{w.text}</span>)}</td>
                    <td>{next ? <button type="button" className="lnk" style={{ minHeight: 26 }} onClick={() => { router.push(`/reports/${next.id}/findings`); }}>Report {next.id} received</button> : <span className="mu">Not received</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div style={{ padding: "10px 12px 0" }}><LimitNote /></div>
      </section>
      <Foot />
    </main>
  );
}
