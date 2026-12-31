"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { shownReports } from "../data/activity.ts";
import { fmt, titleOf, type Finding, type Report } from "../data/canvas.ts";
import { MIN_REASON, OUTCOMES, approve, canClose, decisionOf, isReason, keyOf, mark, problem, sendBack, submit, type Decision, type Mark, type Outcome } from "../data/decisions.ts";
import { loanOf, loansNow, ltv, reportValue } from "../data/loans.ts";
import { timeText } from "../data/proof.ts";
import { LimitNote, LtvBadge } from "./loans.tsx";
import { useSession } from "./session.tsx";
import { Badge, SeverityBadge } from "./ui.tsx";
import { personName } from "../data/names.ts";

const LOOK: Record<Decision["status"], [kind: string, icon: string, text: string]> = {
  open: ["info", "●", "In review"], submitted: ["amber", "◆", "Waiting for approval"], approved: ["ok", "✓", "Approved"], returned: ["no", "–", "Returned to the valuer"],
};
export function StatusBadge({ d }: { d: Decision }): React.JSX.Element {
  const [kind, icon, text] = LOOK[d.status];
  return <Badge kind={kind} icon={icon}>{text}</Badge>;
}

function ReasonField({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (v: string) => void }): React.JSX.Element {
  const left = MIN_REASON - value.trim().length;
  return (
    <div className="co" style={{ gap: 4 }}>
      <label htmlFor={id} className="b s">{label}</label>
      <input id={id} className="fld" style={{ width: "100%" }} maxLength={300} value={value} onChange={(e) => { onChange(e.target.value); }} aria-describedby={`${id}-n`} />
      <span id={`${id}-n`} className="mu s">{left > 0 ? `${left} more character${left === 1 ? "" : "s"} needed` : "The reason is kept in the credit memo."}</span>
    </div>
  );
}

export function DecisionTab({ r, old }: { r: Report; old: boolean }): React.JSX.Element {
  const { activity, act, user, role } = useSession();
  const d = decisionOf(activity, r.id), can = d.status === "open" && role !== "Auditor" && !old;
  return (
    <div className="fade two">
      <section className="pn" style={{ padding: "18px 0 6px" }} aria-label="Findings to decide">
        <div className="ro" style={{ padding: "0 22px 12px" }}><h2>1. Decide each finding</h2><span className="mu s end">High findings must be decided. The others are optional.</span></div>
        {!r.f.length && <p style={{ padding: "0 22px 16px" }}>This report has no findings.</p>}
        {r.f.map((f, i) => <FindingRow key={keyOf(f, i)} f={f} m={d.marks[keyOf(f, i)]} can={can} set={(how, reason) => { act((a, who, at) => mark(a, r.id, keyOf(f, i), how, reason, who, at)); }} id={`f${i}`} />)}
      </section>
      <div className="co">
        {can ? <OutcomePanel key={d.closedAt ?? 0} r={r} d={d} /> : <Result r={r} d={d} />}
        {d.status === "submitted" && <Approval r={r} d={d} />}
        {d.status === "open" && role === "Auditor" && <p className="ph">The Auditor can view decisions, but not make them.</p>}
        {old && d.status === "open" && <p className="ph">A newer version of this report exists, so this version cannot be decided.</p>}
        {d.status === "approved" && user && <p className="mu s">Approved reviews cannot be changed. A new value needs a new report.</p>}
      </div>
    </div>
  );
}

function FindingRow({ f, m, can, set, id }: { f: Finding; m: Mark | undefined; can: boolean; set: (how: Mark["how"] | null, reason: string) => void; id: string }): React.JSX.Element {
  const [asking, setAsking] = useState(false), [reason, setReason] = useState("");
  const info = f.sev === "info";
  return (
    <div style={{ padding: "14px 22px", borderTop: "1px solid var(--ln)" }} role="group" aria-label={`${f.rule} ${f.title}`}>
      <div className="ro" style={{ flexWrap: "nowrap", alignItems: "flex-start" }}>
        <SeverityBadge sev={f.sev} />
        <div style={{ flex: "1 1 0", minWidth: 0 }}><strong>{f.title}</strong><br /><span className="mu s">{f.rule}. {f.text}</span></div>
        {m ? <Badge kind={m.how === "accepted" ? "ok" : "amber"} icon={m.how === "accepted" ? "✓" : "↷"}>{m.how === "accepted" ? "Accepted" : "Overridden"}</Badge> : (info || !can) && <span className="mu s" style={{ whiteSpace: "nowrap" }}>{info ? "For information" : "Not decided"}</span>}
      </div>
      {m?.reason && <p className="s" style={{ marginTop: 8 }}>Reason: {m.reason}</p>}
      {can && !info && !m && !asking && <div className="ro" style={{ marginTop: 10 }}><button type="button" className="btn" onClick={() => { set("accepted", ""); }}>Accept finding</button><button type="button" className="btn" onClick={() => { setAsking(true); }}>Override</button></div>}
      {can && asking && !m && (
        <div className="co" style={{ marginTop: 10, gap: 8 }}>
          <ReasonField id={id} label="Why does this finding not apply?" value={reason} onChange={setReason} />
          <div className="ro"><button type="button" className="btn main1" disabled={!isReason(reason)} onClick={() => { set("overridden", reason); setAsking(false); setReason(""); }}>Save override</button><button type="button" className="btn" onClick={() => { setAsking(false); }}>Cancel</button></div>
        </div>
      )}
      {can && m && <button type="button" className="lnk s" style={{ minHeight: 30 }} onClick={() => { set(null, ""); }}>Change this decision</button>}
    </div>
  );
}

function OutcomePanel({ r, d }: { r: Report; d: Decision }): React.JSX.Element {
  const { activity, act } = useSession();
  const [outcome, setOutcome] = useState<Outcome | undefined>(d.outcome), [text, setText] = useState(d.outcome === "adjust" && d.value ? fmt(d.value) : ""), [reason, setReason] = useState(d.reason);
  const adjusted = Number(text.replace(/[,\s]/g, "")) || 0, stated = reportValue(r.id);
  const why = problem(r, d, outcome, adjusted, reason);
  const loan = loanOf(r, loansNow(activity.decisions)), value = outcome === "adjust" ? adjusted : outcome === "accept" ? stated : 0;
  return (
    <section className="pn co" aria-label="Outcome">
      <div className="ro"><h2>2. Decide the value</h2><span className="end"><StatusBadge d={d} /></span></div>
      {d.note && <p className="ph" style={{ color: "var(--in)" }}><strong>Sent back by {personName(d.closedBy)}:</strong> {d.note}</p>}
      <div role="radiogroup" aria-label="Outcome" className="co" style={{ gap: 4 }}>
        {(Object.keys(OUTCOMES) as Outcome[]).map((o) => <label key={o} className="ro" style={{ minHeight: 40, flexWrap: "nowrap", cursor: "pointer" }}><input type="radio" name="outcome" checked={outcome === o} onChange={() => { setOutcome(o); }} style={{ width: 20, height: 20, accentColor: "var(--g1)" }} /><span>{OUTCOMES[o]}{o === "accept" && stated ? <span className="mu">, QAR {fmt(stated)}</span> : null}</span></label>)}
      </div>
      {outcome === "adjust" && <div className="co" style={{ gap: 4 }}><label htmlFor="adj" className="b s">Adjusted value, QAR</label><input id="adj" className="fld" inputMode="numeric" value={text} onChange={(e) => { setText(e.target.value.replace(/[^\d,]/g, "").slice(0, 15)); }} /><span className="mu s">Your own judgement. CVA does not suggest a value.</span></div>}
      {(outcome === "adjust" || outcome === "return") && <ReasonField id="why" label="Reason" value={reason} onChange={setReason} />}
      {loan && value > 0 && <div className="kv" style={{ alignItems: "center" }}><span>Loan-to-value with this value</span><LtvBadge n={ltv(loan.owed, value)} /></div>}
      <button type="button" className="btn main1" disabled={!!why} onClick={() => { if (outcome) act((a, who, at) => submit(a, r, outcome, adjusted, reason, who, at)); }}>{outcome === "return" ? "Return to the valuer" : "Submit for approval"}</button>
      <p className="mu s" role="status">{why || (outcome === "return" ? "The current value stays until a new report is approved." : "The Head of Valuation then approves it or sends it back.")}</p>
    </section>
  );
}

function Result({ r, d }: { r: Report; d: Decision }): React.JSX.Element {
  const router = useRouter();
  const { activity } = useSession();
  const loan = loanOf(r, loansNow(activity.decisions));
  return (
    <section className="pn co" style={{ gap: 6 }} aria-label="Decision">
      <div className="ro" style={{ paddingBottom: 6 }}><h2>2. Decision on the value</h2><span className="end"><StatusBadge d={d} /></span></div>
      {d.status === "open" ? <p className="mu">No decision yet.</p> : (
        <>
          <div className="kv"><span>Outcome</span><strong>{d.outcome ? OUTCOMES[d.outcome] : ""}</strong></div>
          {d.value !== undefined && <div className="kv"><span>Accepted value</span><strong>QAR {fmt(d.value)}</strong></div>}
          {d.reason && <div className="kv"><span>Reason</span><span style={{ textAlign: "right" }}>{d.reason}</span></div>}
          {loan && d.value !== undefined && d.before !== undefined && <div className="kv" style={{ alignItems: "center" }}><span>Loan-to-value, before and with this value</span><span className="ro" style={{ gap: 6, flexWrap: "nowrap" }}><LtvBadge n={ltv(loan.owed, d.before)} />→<LtvBadge n={ltv(loan.owed, d.value)} /></span></div>}
          <div className="kv"><span>{d.status === "returned" ? "Returned by" : "Submitted by"}</span><strong>{personName(d.by)}, {timeText(d.at)}</strong></div>
          {d.status === "approved" && d.closedAt && <div className="kv"><span>Approved by</span><strong>{personName(d.closedBy)}, {timeText(d.closedAt)}</strong></div>}
          {loan && <LimitNote />}
          {d.status !== "returned" && <button type="button" className="btn" onClick={() => { router.push(`/reports/${r.id}/memo`); }}>Open the credit memo</button>}
        </>
      )}
    </section>
  );
}

function Approval({ r, d }: { r: Report; d: Decision }): React.JSX.Element {
  const { act, user, role } = useSession();
  const [back, setBack] = useState(false), [note, setNote] = useState("");
  const isHead = role === "Head of Valuation";
  if (!canClose(d, user, isHead)) return <p className="ph">{isHead ? "You submitted this review, so someone else must approve it." : "Waiting for the Head of Valuation."}</p>;
  return (
    <section className="pn co" aria-label="Approval">
      <h2>3. Approve</h2>
      <p>After approval, the accepted value counts in the Portfolio and the Stress test.</p>
      {!back && <div className="ro"><button type="button" className="btn main1" onClick={() => { act((a, who, at) => approve(a, r.id, who, isHead, at)); }}>Approve</button><button type="button" className="btn" onClick={() => { setBack(true); }}>Send back</button></div>}
      {back && <><ReasonField id="back" label="What should the reviewer change?" value={note} onChange={setNote} /><div className="ro"><button type="button" className="btn main1" disabled={!isReason(note)} onClick={() => { act((a, who, at) => sendBack(a, r.id, note, who, isHead, at)); }}>Send back to the reviewer</button><button type="button" className="btn" onClick={() => { setBack(false); }}>Cancel</button></div></>}
    </section>
  );
}

/** In the inbox of the Head: the reviews that wait for approval. */
export function ApprovalQueue(): React.JSX.Element | null {
  const router = useRouter();
  const { activity } = useSession();
  const waiting = shownReports(activity).filter((r) => decisionOf(activity, r.id).status === "submitted");
  if (!waiting.length) return null;
  return (
    <section className="dk co" style={{ flex: "none", padding: "18px 24px", gap: 10 }} aria-label="Waiting for approval">
      <h2>{waiting.length} review{waiting.length === 1 ? "" : "s"} waiting for approval</h2>
      {waiting.map((r) => { const d = decisionOf(activity, r.id); return <div key={r.id} className="ro"><span style={{ flex: "1 1 300px" }}><strong>{r.id}, {titleOf(r)}</strong><span className="mu"> QAR {fmt(d.value ?? 0)}, submitted by {personName(d.by)}</span></span><button type="button" className="btn lime" onClick={() => { router.push(`/reports/${r.id}/decision`); }}>Open {r.id}</button></div>; })}
    </section>
  );
}
