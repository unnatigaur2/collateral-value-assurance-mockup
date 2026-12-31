"use client";

import { useRouter } from "next/navigation";
import { StatusBadge } from "../../../components/assignment-status.tsx";
import { useSession } from "../../../components/session.tsx";
import { assignmentsOf, isOverdue, statusOf, firmOfUser } from "../../../data/assignments.ts";
import { firmName } from "../../../data/names.ts";

export default function Assignments(): React.JSX.Element {
  const router = useRouter();
  const { activity, user } = useSession();
  const mine = assignmentsOf(user, activity.requests);
  return (
    <main className="main fade">
      <header><h1 className="h1">My assignments</h1><p className="mu" style={{ fontSize: 14, marginTop: 8 }}>Properties the bank has asked {firmName(firmOfUser(user) ?? "")} to value.</p></header>
      <section className="pn" style={{ flex: "none", padding: "8px 6px", overflowX: "auto" }}>
        <table className="tb">
          <thead><tr>{["Assignment", "Property", "Plot", "Instructed", "Due", "Status"].map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
          <tbody>
            {mine.map((s) => {
              const open = (): void => { router.push(`/assignments/${s.id}`); };
              return <tr key={s.id} className="go" onClick={open}><th scope="row"><button type="button" className="b" style={{ minHeight: 26, fontWeight: 700 }}>{s.id}</button></th><td>{s.type}, {s.district}</td><td>{s.plot}</td><td>{s.instructed}</td><td>{s.due}</td><td><StatusBadge status={statusOf(activity, s)} overdue={isOverdue(activity, s)} /></td></tr>;
            })}
          </tbody>
        </table>
        {!mine.length && <p className="mu" style={{ padding: "18px 12px" }}>No assignments yet. When the bank asks you to value a property, it appears here.</p>}
      </section>
    </main>
  );
}
