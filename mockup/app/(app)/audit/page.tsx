"use client";

import { useEffect, useState } from "react";
import { useSession } from "../../../components/session.tsx";
import { st } from "../../../components/st.ts";
import { useToast } from "../../../components/toast.tsx";
import { Badge, Seg } from "../../../components/ui.tsx";
import { SAMPLE_LAST, auditRows, type AuditRow } from "../../../data/activity.ts";
import { fmt } from "../../../data/canvas.ts";
import { personName } from "../../../data/names.ts";

type Category = "All" | "Change" | "Security" | "Access";
const LOOK: Record<string, [kind: string, icon: string]> = { Change: ["ok", "+"], Security: ["info", "●"], Access: ["no", "→"] };

export default function AuditLog(): React.JSX.Element {
  const { activity } = useSession();
  const all = auditRows(activity), total = all[0]?.no ?? SAMPLE_LAST;
  const [toast, say] = useToast();
  const [check, setCheck] = useState<"before" | "running" | "now">("before");
  const [category, setCategory] = useState<Category>("All");
  const [user, setUser] = useState("");
  const [entity, setEntity] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const running = check === "running";

  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => { setCheck("now"); }, 1100);
    return () => { clearTimeout(timer); };
  }, [running]);

  const rows = all.filter((a) => (category === "All" || a.category === category) && (!user || a.who === user) && (!entity || a.entity === entity) && (!from || a.day >= from) && (!to || a.day <= to));
  const filtered = !!(user || entity || from || to || category !== "All");
  const options = (key: "who" | "entity"): string[] => [...new Set(all.map((a: AuditRow) => a[key]))].sort();
  return (
    <main className="main fade">
      <header><h1 className="h1">Audit log</h1></header>
      <section className="dk ro" style={{ padding: "24px 26px", gap: 20 }}>
        <svg aria-hidden="true" width="58" height="58" viewBox="0 0 24 24" fill="none" stroke="#DFB642" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6zM9 12l2 2 4-4" /></svg>
        <div style={{ flex: "1 1 340px" }} aria-live="polite">
          <p style={st("font-size: 19px; line-height: 1.08; letter-spacing: -.035em; font-weight: 700")}>{running ? "Checking the audit chain…" : "Audit chain verified"}</p>
          <p className="mu" style={{ marginTop: 6 }}>Entries 1 to {fmt(total)} match the exported anchor. {check === "now" ? "Checked just now (simulated)." : "Checked when this page opened (simulated)."}</p>
        </div>
        <button type="button" className="btn gh" onClick={() => { say("Anchors exported (simulated)"); }}>Export anchors</button>
        <button type="button" className="btn lime" disabled={running} onClick={() => { setCheck("running"); }}>Verify now</button>
      </section>
      <section className="pn" style={{ padding: 0 }}>
        <div className="ro" style={{ padding: "14px 20px" }}>
          <Seg<Category> label="Category" value={category} options={[["All", "All"], ["Change", "Change"], ["Security", "Security"], ["Access", "Access"]]} onPick={setCategory} />
          <label className="sr" htmlFor="au">User</label><select id="au" className="fld" value={user} onChange={(e) => { setUser(e.target.value); }}><option value="">All users</option>{options("who").map((o) => <option key={o} value={o}>{personName(o, activity.valuers)}</option>)}</select>
          <label className="sr" htmlFor="ae">Entity</label><select id="ae" className="fld" value={entity} onChange={(e) => { setEntity(e.target.value); }}><option value="">All entities</option>{options("entity").map((o) => <option key={o}>{o}</option>)}</select>
          <label className="ro" style={{ gap: 6 }}><span className="mu">From</span><input className="fld" type="date" value={from} onChange={(e) => { setFrom(e.target.value); }} /></label>
          <label className="ro" style={{ gap: 6 }}><span className="mu">To</span><input className="fld" type="date" value={to} onChange={(e) => { setTo(e.target.value); }} /></label>
          {filtered && <button type="button" className="lnk" onClick={() => { setCategory("All"); setUser(""); setEntity(""); setFrom(""); setTo(""); }}>Clear filters</button>}
        </div>
        {!rows.length && <div className="co" style={{ padding: "34px 22px", borderTop: "1px solid var(--ln)" }}><h2>No entries match</h2><p className="mu">Change or clear the filters.</p></div>}
        {rows.length > 0 && (
          <div style={{ overflowX: "auto" }}>
            <table className="tb" style={{ minWidth: 760 }}>
              <thead><tr><th scope="col" style={{ paddingLeft: 22 }}>Entry</th><th scope="col">Time (Asia/Qatar)</th><th scope="col">Who</th><th scope="col">Category</th><th scope="col">What happened</th><th scope="col">Entity</th></tr></thead>
              <tbody>
                {rows.map((a) => {
                  const [look, icon] = LOOK[a.category] ?? ["no", "–"];
                  return <tr key={a.no}><th scope="row" style={{ paddingLeft: 22 }}>{fmt(a.no)}</th><td>{a.time}</td><td className="b">{personName(a.who, activity.valuers)}</td><td><Badge kind={look} icon={icon}>{a.category}</Badge></td><td>{a.what}</td><td>{a.entity}</td></tr>;
                })}
              </tbody>
            </table>
          </div>
        )}
        <p className="mu s" style={{ padding: "12px 22px" }}>{rows.length} of the latest {all.length} entries shown. The log holds {fmt(total)} entries.</p>
      </section>
      {toast}
    </main>
  );
}
