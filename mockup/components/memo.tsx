"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { count, firmName, fmt, titleOf, type Report } from "../data/canvas.ts";
import { OUTCOMES, decisionOf, keyOf } from "../data/decisions.ts";
import { docOf } from "../data/docs.ts";
import { LOANS, loanOf, ltv, reportValue } from "../data/loans.ts";
import { timeText } from "../data/proof.ts";
import { LimitNote, LtvBadge } from "./loans.tsx";
import { StatusBadge } from "./decision.tsx";
import { useSession } from "./session.tsx";
import { Message, SeverityBadge } from "./ui.tsx";
import { personName } from "../data/names.ts";

/** The Credit Committee memo, filled from the review. Nothing in it is written by AI. */
export function Memo({ r }: { r: Report }): React.JSX.Element {
  const router = useRouter();
  const { activity, recordReport } = useSession();
  const d = decisionOf(activity, r.id), made = d.status === "submitted" || d.status === "approved";
  useEffect(() => { if (made) recordReport("Viewed credit memo", r.id); }, [made, r.id, recordReport]);
  if (!made) return <Message title="No credit memo yet" text={d.status === "returned" ? "This report was returned to the valuer, so there is no value to put to the Credit Committee." : "The memo is made when the review is submitted."}><button type="button" className="btn main1" onClick={() => { router.push(`/reports/${r.id}/decision`); }}>Open the decision</button></Message>;
  const f = docOf(r.id).facts, loan = loanOf(r, LOANS), stated = reportValue(r.id), value = d.value ?? 0;
  const list = r.f.map((x, i) => ({ x, m: d.marks[keyOf(x, i)] })).filter(({ x }) => x.sev !== "info");
  return (
    <section className="pn co fade" style={{ padding: "26px 30px", maxWidth: 980, gap: 18 }} aria-label="Credit Committee memo">
      <div className="ro">
        <div><h2 style={{ fontSize: 18, letterSpacing: "-.03em" }}>Credit Committee memo</h2><p className="mu">{titleOf(r)}. Report {r.id}{loan ? `, loan ${loan.ref}` : ""}. Prototype with sample data.</p></div>
        <div className="ro end"><StatusBadge d={d} /><button type="button" className="btn main1 noprint" onClick={() => { recordReport("Printed credit memo", r.id); print(); }}>Print memo</button></div>
      </div>
      {d.status === "submitted" && <p className="ph">Draft. The Head of Valuation has not approved this value yet.</p>}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "18px 34px" }}>
        <div><h3 style={{ fontSize: 14, paddingBottom: 6 }}>Value</h3>
          <div className="kv"><span>Reported by the valuer</span><strong>QAR {fmt(stated)}</strong></div>
          <div className="kv"><span>Accepted value</span><strong>QAR {fmt(value)}</strong></div>
          <div className="kv"><span>Decision</span><strong>{d.outcome ? OUTCOMES[d.outcome] : ""}</strong></div>
          {d.reason && <div className="kv"><span>Reason</span><span style={{ textAlign: "right" }}>{d.reason}</span></div>}
          <div className="kv"><span>Valuer</span><strong>{firmName(r.v)}</strong></div>
          <div className="kv"><span>Valuation date, method</span><strong>{f.valued}, {r.m}</strong></div>
        </div>
        <div><h3 style={{ fontSize: 14, paddingBottom: 6 }}>Effect on the loan</h3>
          {loan && d.before !== undefined ? <>
            <div className="kv"><span>Outstanding loan</span><strong>QAR {fmt(loan.owed)}</strong></div>
            <div className="kv"><span>Value before this review</span><strong>QAR {fmt(d.before)}</strong></div>
            <div className="kv" style={{ alignItems: "center" }}><span>Loan-to-value before</span><LtvBadge n={ltv(loan.owed, d.before)} /></div>
            <div className="kv" style={{ alignItems: "center" }}><span>Loan-to-value with the accepted value</span><LtvBadge n={ltv(loan.owed, value)} /></div>
            <LimitNote />
          </> : <p className="mu">No matching loan was found for this property.</p>}
        </div>
      </div>
      <div><h3 style={{ fontSize: 14, paddingBottom: 6 }}>Findings: {count(r, "red")} high, {count(r, "amber")} medium</h3>
        {!list.length && <p className="mu">No high or medium findings.</p>}
        {list.length > 0 && <table className="tb"><thead><tr><th scope="col">Finding</th><th scope="col">Severity</th><th scope="col">Decision</th></tr></thead><tbody>{list.map(({ x, m }, i) => <tr key={i}><th scope="row">{x.title} <span className="mu s">{x.rule}</span></th><td><SeverityBadge sev={x.sev} /></td><td>{m ? (m.how === "accepted" ? "Accepted" : `Overridden: ${m.reason}`) : "Not decided"}</td></tr>)}</tbody></table>}
      </div>
      <div><h3 style={{ fontSize: 14, paddingBottom: 6 }}>Sign-off</h3>
        <div className="kv"><span>Submitted by</span><strong>{personName(d.by)}, {timeText(d.at)}</strong></div>
        <div className="kv"><span>Approved by</span><strong>{d.status === "approved" && d.closedAt ? `${personName(d.closedBy)}, ${timeText(d.closedAt)}` : "Not approved yet"}</strong></div>
        <p className="mu s">Times are Asia/Qatar.</p>
      </div>
    </section>
  );
}
