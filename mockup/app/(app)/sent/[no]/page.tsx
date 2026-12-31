"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";
import { Milestones } from "../../../../components/milestones.tsx";
import { OwnReport } from "../../../../components/own-report.tsx";
import { useSession } from "../../../../components/session.tsx";
import { reportIn, versionOf } from "../../../../data/activity.ts";
import { sentReport, statusOfReport } from "../../../../data/assignments.ts";
import { valuerSteps } from "../../../../data/milestones.ts";

/** T42: the valuer's own report. It shows what was read from the PDF, and nothing of the bank's review. */
export default function SentReportPage(): React.JSX.Element | null {
  const router = useRouter();
  const { no } = useParams<{ no: string }>();
  const { activity, user, recordReport } = useSession();
  const id = sentReport(activity, user, no);

  useEffect(() => { if (id) recordReport("Viewed report", id); else router.replace("/assignments"); }, [id, recordReport, router]);
  const r = id ? reportIn(activity, id) : undefined;
  if (!id || !r) return null;

  const status = statusOfReport(activity, id);
  const facts: [string, string][] = [["Version", String(versionOf(id))], ["File", activity.uploads.find((u) => u.id === id)?.file ?? ""], ["Value stated in report", r.value ?? "Not found"]];
  return (
    <main className="main fade">
      <header><button type="button" className="lnk" onClick={() => { router.push("/sent"); }}>Back to reports without an assignment</button><h1 className="h1">Report {no}</h1></header>
      <Milestones steps={valuerSteps(status)} />
      <section className="pn" style={{ flex: "none" }} aria-label="Report">
        {facts.map(([name, value]) => <div key={name} className="kv"><span>{name}</span><strong style={{ overflowWrap: "anywhere" }}>{value}</strong></div>)}
        {status === "Returned" && <p role="note" style={{ marginTop: 10, overflowWrap: "anywhere" }}><strong>Returned by the bank:</strong> {activity.decisions[id]?.reason}</p>}
      </section>
      <OwnReport key={id} r={r} />
    </main>
  );
}
