"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";
import { JobPanel } from "../../../../components/job-panel.tsx";
import { Milestones } from "../../../../components/milestones.tsx";
import { useSession } from "../../../../components/session.tsx";
import { UploadButton } from "../../../../components/upload-dialog.tsx";
import { ValuerReport } from "../../../../components/valuer-report.tsx";
import { isOwnId, noOf, reportIn, versionOf } from "../../../../data/activity.ts";
import { assignmentsOf, isOverdue, reasonOf, reportIdOf, statusOf } from "../../../../data/assignments.ts";
import { decisionOf } from "../../../../data/decisions.ts";
import { valuerSteps } from "../../../../data/milestones.ts";
import { firmName } from "../../../../data/names.ts";

export default function AssignmentPage(): React.JSX.Element | null {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const { activity, user, record, jobs, uploadFiles, dismiss } = useSession();
  // Only the firm's own assignments can be opened.
  const s = assignmentsOf(user, activity.requests).find((a) => a.id === id);

  useEffect(() => { if (s) record("Access", "Viewed assignment", `Assignment ${s.id}`); else router.replace("/assignments"); }, [s, record, router]);
  if (!s) return null;

  const status = statusOf(activity, s), overdue = isOverdue(activity, s), reportId = reportIdOf(activity, s), r = reportId ? reportIn(activity, reportId) : undefined;
  const mine = jobs.filter((j) => j.assignment === s.id), busy = mine.some((j) => j.state === "waiting" || j.state === "running");
  // A fixed sample report cannot take a new version.
  const version = status === "Returned" && reportId && isOwnId(reportId) ? noOf(reportId) : undefined;
  const d = decisionOf(activity, reportId ?? "");
  const facts: [string, string][] = [["Property", `${s.type}, ${s.district}`], ["Plot number", s.plot], ["Instructed", s.instructed], ["Due", s.due],
    ...(reportId && r ? [["Report", `${noOf(reportId)}, version ${versionOf(reportId)}`], ["Value stated in report", r.value ?? "Not found"]] satisfies [string, string][] : [])];
  return (
    <main className="main fade">
      <header className="ro" style={{ alignItems: "flex-end" }}>
        <div><button type="button" className="lnk" onClick={() => { router.push("/assignments"); }}>Back to my assignments</button><h1 className="h1">Assignment {s.id}</h1></div>
        {(status === "Assigned" || version) && <UploadButton style={{ marginLeft: "auto" }} label={version ? "Upload corrected report" : "Upload valuation report"} about={`For ${s.type.toLowerCase()} in ${s.district}. The PDF must name plot ${s.plot} and ${firmName(s.firm)}.`} busy={busy} onSend={(file) => { uploadFiles([{ file, title: "" }], version, s.id); }} />}
      </header>
      <Milestones steps={valuerSteps(status, s, overdue)} />
      {mine.filter((job) => job.state !== "ready").map((job) => <JobPanel key={job.key} job={job} dismiss={() => { dismiss(job.key); }} />)}
      <ValuerReport facts={facts} status={status} overdue={overdue} reason={reasonOf(status, d.reason, s.due, overdue)} r={r} d={d} note={status === "Returned" && !version ? "This is a fixed sample report, so it takes no new version here." : undefined} />
    </main>
  );
}
