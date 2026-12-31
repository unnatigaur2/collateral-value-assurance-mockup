"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { Corrections } from "../../../../components/corrections.tsx";
import { JobPanel } from "../../../../components/job-panel.tsx";
import { Milestones } from "../../../../components/milestones.tsx";
import { OwnReport, type OwnReportHandle } from "../../../../components/own-report.tsx";
import { useSession } from "../../../../components/session.tsx";
import { Foot } from "../../../../components/ui.tsx";
import { isOwnId, noOf, reportIn, versionOf } from "../../../../data/activity.ts";
import { assignmentsOf, isOverdue, reportIdOf, statusOf } from "../../../../data/assignments.ts";
import { decisionOf } from "../../../../data/decisions.ts";
import { valuerSteps } from "../../../../data/milestones.ts";

export default function AssignmentPage(): React.JSX.Element | null {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const { activity, user, record, jobs, uploadFiles, dismiss } = useSession();
  const own = useRef<OwnReportHandle>(null);
  // Only the firm's own assignments can be opened.
  const s = assignmentsOf(user, activity.requests).find((a) => a.id === id);

  useEffect(() => { if (s) record("Access", "Viewed assignment", `Assignment ${s.id}`); else router.replace("/assignments"); }, [s, record, router]);
  if (!s) return null;

  const status = statusOf(activity, s), reportId = reportIdOf(activity, s), r = reportId ? reportIn(activity, reportId) : undefined;
  const mine = jobs.filter((j) => j.assignment === s.id), busy = mine.some((j) => j.state === "waiting" || j.state === "running");
  // A fixed sample report cannot take a new version.
  const version = status === "Returned" && reportId && isOwnId(reportId) ? noOf(reportId) : undefined;
  const canSend = !busy && (status === "Assigned" || !!version);
  const facts: [string, string][] = [["Property", `${s.type}, ${s.district}`], ["Plot number", s.plot], ["Instructed", s.instructed], ["Due", s.due],
    ...(reportId && r ? [["Report", `${noOf(reportId)}, version ${versionOf(reportId)}`], ["Value stated in report", r.value ?? "Not found"]] satisfies [string, string][] : [])];
  return (
    <main className="main fade">
      <header><button type="button" className="lnk" onClick={() => { router.push("/assignments"); }}>Back to my assignments</button><h1 className="h1">Assignment {s.id}</h1></header>
      <Milestones steps={valuerSteps(status, s, isOverdue(activity, s))} />
      <section className="pn" style={{ flex: "none" }} aria-label="Assignment">
        {facts.map(([name, value]) => <div key={name} className="kv"><span>{name}</span><strong>{value}</strong></div>)}
      </section>
      {status === "Returned" && r && <Corrections r={r} d={decisionOf(activity, r.id)} onQuote={(q) => { own.current?.show(q); }} note={version ? undefined : "This is a fixed sample report, so it takes no new version here."} />}
      {canSend && (
        <label className="dk drop">
          <strong style={{ fontSize: 20 }}>{version ? "Upload corrected report" : "Upload valuation report"}</strong>
          <span className="mu">One PDF, up to 50 MB and 150 pages. Use fictional files only. It is read in this browser and not sent anywhere.</span>
          <input className="sr" type="file" accept="application/pdf,.pdf" aria-label="Choose the PDF file" onChange={(e) => { const files = [...(e.target.files ?? [])]; if (files.length) uploadFiles(files.map((file) => ({ file, title: "" })), version, s.id); e.target.value = ""; }} />
          <span className="btn lime">Choose file</span>
        </label>
      )}
      {mine.filter((job) => job.state !== "ready").map((job) => <JobPanel key={job.key} job={job} dismiss={() => { dismiss(job.key); }} />)}
      {r && <><h2 style={{ marginTop: 4 }}>Your report</h2><OwnReport key={r.id} r={r} ref={own} /></>}
      <Foot />
    </main>
  );
}
