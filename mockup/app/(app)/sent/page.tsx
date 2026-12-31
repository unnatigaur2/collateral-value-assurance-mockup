"use client";

import { useRouter } from "next/navigation";
import { Fragment, useState } from "react";
import { StatusBadge } from "../../../components/assignment-status.tsx";
import { JobPanel } from "../../../components/job-panel.tsx";
import { useSession } from "../../../components/session.tsx";
import { Foot } from "../../../components/ui.tsx";
import { noOf, reportIn, versionOf } from "../../../data/activity.ts";
import { sentDirectly, statusOfReport, firmOfUser } from "../../../data/assignments.ts";

/** T43: the reports a valuer sends without an assignment. */
export default function SentWithoutAssignment(): React.JSX.Element {
  const router = useRouter();
  const { activity, user, jobs, uploadFiles, dismiss } = useSession();
  const [over, setOver] = useState(false);
  // T41: the firm's files that answer no assignment.
  const mine = jobs.filter((j) => !j.assignment && j.firm === firmOfUser(user)), busy = mine.some((j) => j.state === "waiting" || j.state === "running");
  const sent = sentDirectly(activity, user);
  const send = (files: FileList | null, of?: string): void => { const file = files?.[0]; if (file && !busy) uploadFiles([{ file, title: "" }], of); };
  return (
    <main className="main fade">
      <header><h1 className="h1">Without an assignment</h1><p className="mu" style={{ fontSize: 15, marginTop: 8 }}>Send a report that the bank did not ask for in an assignment.</p></header>
      <label className={over ? "dk drop on" : "dk drop"} style={{ flex: "none" }} onDragOver={(e) => { e.preventDefault(); setOver(!busy); }} onDragLeave={() => { setOver(false); }} onDrop={(e) => { e.preventDefault(); setOver(false); send(e.dataTransfer.files); }}>
        <strong style={{ fontSize: 20 }}>Upload a report</strong>
        <span className="mu">One PDF, up to 50 MB and 150 pages. Drop it here or choose it. Use fictional files only. It is read in this browser and not sent anywhere.</span>
        <input className="sr" type="file" accept="application/pdf,.pdf" disabled={busy} aria-label="Choose a PDF file without an assignment" onChange={(e) => { send(e.target.files); e.target.value = ""; }} />
        <span className="btn lime">{busy ? "Processing" : "Choose file"}</span>
      </label>
      {mine.filter((job) => job.state !== "ready").map((job) => <JobPanel key={job.key} job={job} dismiss={() => { dismiss(job.key); }} />)}
      {sent.length > 0 && (
        <section className="pn" style={{ flex: "none", padding: "8px 6px", overflowX: "auto" }} aria-label="Sent without an assignment">
          <h2 style={{ padding: "8px 16px" }}>Sent without an assignment</h2>
          <table className="tb">
            <thead><tr>{["Report", "Version", "File", "Value stated in report", "Status"].map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
            <tbody>
              {sent.map((id) => {
                const status = statusOfReport(activity, id);
                const open = (): void => { router.push(`/sent/${noOf(id)}`); };
                return (
                  <Fragment key={id}>
                    <tr className="go" onClick={open}><th scope="row"><button type="button" className="b" style={{ minHeight: 26, fontWeight: 700 }}>{noOf(id)}</button></th><td>{versionOf(id)}</td><td style={{ overflowWrap: "anywhere" }}>{activity.uploads.find((u) => u.id === id)?.file}</td><td>{reportIn(activity, id)?.value ?? "Not found"}</td><td><StatusBadge status={status} overdue={false} /></td></tr>
                    {status === "Returned" && (
                      <tr><td colSpan={5} style={{ overflowWrap: "anywhere" }}>
                        <strong>Returned by the bank:</strong> {activity.decisions[id]?.reason}{" "}
                        <label className="btn pick" style={{ marginLeft: 12 }}>
                          <input className="sr" type="file" accept="application/pdf,.pdf" disabled={busy} aria-label={`Choose the corrected PDF for ${noOf(id)}`} onChange={(e) => { send(e.target.files, noOf(id)); e.target.value = ""; }} />
                          Upload corrected report
                        </label>
                      </td></tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </section>
      )}
      <Foot />
    </main>
  );
}
