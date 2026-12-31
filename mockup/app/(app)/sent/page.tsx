"use client";

import { useRouter } from "next/navigation";
import { StatusBadge } from "../../../components/assignment-status.tsx";
import { JobPanel } from "../../../components/job-panel.tsx";
import { useSession } from "../../../components/session.tsx";
import { UploadButton } from "../../../components/upload-dialog.tsx";
import { noOf, reportIn, versionOf } from "../../../data/activity.ts";
import { firmOfUser, sentDirectly, statusOfReport } from "../../../data/assignments.ts";
import { firmName } from "../../../data/names.ts";

/** T43: the reports a valuer sends without an assignment. */
export default function SentWithoutAssignment(): React.JSX.Element {
  const router = useRouter();
  const { activity, user, jobs, uploadFiles, dismiss } = useSession();
  // T41: the firm's files that answer no assignment.
  const firm = firmOfUser(user), mine = jobs.filter((j) => !j.assignment && j.firm === firm), busy = mine.some((j) => j.state === "waiting" || j.state === "running");
  const sent = sentDirectly(activity, user);
  return (
    <main className="main fade">
      <header className="ro" style={{ alignItems: "flex-end" }}>
        <div><h1 className="h1">Without an assignment</h1><p className="mu" style={{ marginTop: 8 }}>Reports you sent that the bank did not ask for in an assignment.</p></div>
        <UploadButton style={{ marginLeft: "auto" }} label="Upload a report" about={`The PDF must name ${firmName(firm ?? "")} as the valuer.`} busy={busy} onSend={(file) => { uploadFiles([{ file, title: "" }]); }} />
      </header>
      {mine.filter((job) => job.state !== "ready").map((job) => <JobPanel key={job.key} job={job} dismiss={() => { dismiss(job.key); }} />)}
      <section className="pn" style={{ flex: "none", padding: "8px 6px", overflowX: "auto" }} aria-label="Sent without an assignment">
        {sent.length ? (
          <table className="tb">
            <thead><tr>{["Report", "Property", "File", "Value stated in report", "Status"].map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
            <tbody>
              {sent.map((id) => {
                const r = reportIn(activity, id);
                const open = (): void => { router.push(`/sent/${noOf(id)}`); };
                return <tr key={id} className="go" onClick={open}><th scope="row"><button type="button" className="b" style={{ minHeight: 26, fontWeight: 700 }}>{noOf(id)}</button><span className="mu s" style={{ display: "block", fontWeight: 500 }}>Version {versionOf(id)}</span></th><td>{r?.prop}</td><td style={{ overflowWrap: "anywhere" }}>{activity.uploads.find((u) => u.id === id)?.file}</td><td>{r?.value ?? "Not found"}</td><td><StatusBadge status={statusOfReport(activity, id)} overdue={false} /></td></tr>;
              })}
            </tbody>
          </table>
        ) : <div className="empty"><strong>No reports yet</strong><p className="mu">Use “Upload a report” to send your first one.</p></div>}
      </section>
    </main>
  );
}
