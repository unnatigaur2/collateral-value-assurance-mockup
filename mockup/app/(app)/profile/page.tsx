"use client";

import { useRouter } from "next/navigation";
import { useSession } from "../../../components/session.tsx";
import { ValuerDocs } from "../../../components/valuer-docs.tsx";
import { assignmentsOf } from "../../../data/assignments.ts";
import { FIRMS, profileOf } from "../../../data/valuers.ts";
import { firmName, loginOf } from "../../../data/names.ts";

/** T47: what the bank keeps about the valuer. A new valuer lands here at the first sign-in. */
export default function Profile(): React.JSX.Element | null {
  const router = useRouter();
  const { activity, user } = useSession();
  const v = profileOf(activity, user), firm = FIRMS.find((f) => f.code === v?.firm);
  if (!v || !firm) return null;
  const count = assignmentsOf(user, activity.requests).length;
  const facts: [string, string][] = [["Name", v.name], ["Firm", firmName(v.firm)], ["Email address", v.email], ["Username", loginOf(v.user, activity.valuers)], ["Registration number", firm.registration], ["Registration valid until", firm.until]];
  return (
    <main className="main fade">
      <header><h1 className="h1">Welcome, {v.name}</h1><p className="mu" style={{ fontSize: 14, marginTop: 8 }}>The bank has given you access to receive assignments and send your valuation reports.</p></header>
      <section className="pn ro" style={{ flex: "none" }} aria-label="Assignments"><p>{count ? `The bank has asked you to value ${count} ${count === 1 ? "property" : "properties"}.` : "The bank has not asked you to value a property yet."}</p><button type="button" className="btn main1 end" onClick={() => { router.push("/assignments"); }}>Go to my assignments</button></section>
      <section className="pn" style={{ flex: "none" }} aria-label="My details"><h2 style={{ paddingBottom: 8 }}>My details</h2>{facts.map(([name, value]) => <div key={name} className="kv"><span>{name}</span><strong style={{ overflowWrap: "anywhere" }}>{value}</strong></div>)}<p className="mu s" style={{ marginTop: 8 }}>Only the bank can change these details.</p></section>
      <section className="pn" style={{ flex: "none" }} aria-label="My documents"><h2 style={{ paddingBottom: 8 }}>My documents</h2><ValuerDocs v={v} /></section>
    </main>
  );
}
