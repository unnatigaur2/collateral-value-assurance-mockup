"use client";

import { useState } from "react";
import { TODAY, type Loan } from "../data/loans.ts";
import { CHOICES, FIRST_DUE, dueText, isWaiting, progressOf, requestRevaluation, type Progress, type Request } from "../data/requests.ts";
import { useSession } from "./session.tsx";
import { Badge } from "./ui.tsx";
import { firmName } from "../data/names.ts";

const LOOK: Record<Progress, [kind: string, icon: string]> = { Requested: ["info", "●"], "Report received": ["ok", "✓"], "Returned to the valuer": ["amber", "◆"] };

/** T44: the open request of a row, or the button to make one. */
export function RequestCell({ loan, request, canAsk, asking, ask }: { loan: Loan; request?: Request; canAsk: boolean; asking: boolean; ask: () => void }): React.JSX.Element {
  const { activity } = useSession();
  if (request) {
    const progress = progressOf(activity, request), [kind, icon] = LOOK[progress];
    return <><Badge kind={kind} icon={icon}>{progress}</Badge><span className="mu s" style={{ display: "block", marginTop: 4, whiteSpace: "nowrap" }}>{firmName(request.firm)}, due {request.due}</span></>;
  }
  if (canAsk && isWaiting(activity, loan.ref)) return <span className="mu">Review the report first</span>;
  return canAsk ? <button type="button" className="btn" aria-label={`Request revaluation of ${loan.ref}`} aria-expanded={asking} disabled={asking} onClick={ask}>Request revaluation</button> : <span className="mu">Not requested</span>;
}

export function RequestForm({ loan, close }: { loan: Loan; close: (sent?: string) => void }): React.JSX.Element {
  const { act, role } = useSession();
  const [firm, setFirm] = useState(""), [due, setDue] = useState("");
  const ready = firm && dueText(due);
  const send = (): void => {
    act((a, who, at) => requestRevaluation(a, loan.ref, firm, due, who, role === "Head of Valuation", at));
    close(`Revaluation of ${loan.ref} requested from ${firmName(firm)}.`);
  };
  return (
    <form className="ro" aria-label={`Request revaluation of ${loan.ref}`} style={{ alignItems: "flex-end", gap: 14 }} onSubmit={(e) => { e.preventDefault(); if (ready) send(); }}>
      <div className="co" style={{ gap: 4 }}><label htmlFor="rq-firm" className="b s">Valuer firm</label>
        <select id="rq-firm" className="fld" autoFocus value={firm} onChange={(e) => { setFirm(e.target.value); }}>
          <option value="">Choose a firm</option>
          {CHOICES.map(({ code, expired }) => <option key={code} value={code} disabled={expired}>{firmName(code)}{code === loan.firm && " – Valued it last time"}{expired && " – Panel status expired"}</option>)}
        </select>
      </div>
      <div className="co" style={{ gap: 4 }}><label htmlFor="rq-due" className="b s">Due date, after {TODAY}</label><input id="rq-due" className="fld" type="date" min={FIRST_DUE} value={due} onChange={(e) => { setDue(e.target.value); }} /></div>
      <button type="submit" className="btn main1" disabled={!ready}>Send request</button>
      <button type="button" className="btn" onClick={() => { close(); }}>Cancel</button>
    </form>
  );
}
