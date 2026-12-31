"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";
import { JobPanel } from "../../../../components/job-panel.tsx";
import { Milestones } from "../../../../components/milestones.tsx";
import { useSession } from "../../../../components/session.tsx";
import { UploadButton } from "../../../../components/upload-dialog.tsx";
import { ValuerReport } from "../../../../components/valuer-report.tsx";
import { reportIn, versionOf } from "../../../../data/activity.ts";
import { reasonOf, sentReport, statusOfReport } from "../../../../data/assignments.ts";
import { decisionOf } from "../../../../data/decisions.ts";
import { valuerSteps } from "../../../../data/milestones.ts";

/** T42: the valuer's own report. It shows what was read from the PDF and, when returned, what to correct (T46). */
export default function SentReportPage(): React.JSX.Element | null {
  const router = useRouter();
  const { no } = useParams<{ no: string }>();
  const { activity, user, recordReport, jobs, uploadFiles, dismiss } = useSession();
  const id = sentReport(activity, user, no);

  useEffect(() => { if (id) recordReport("Viewed report", id); else router.replace("/assignments"); }, [id, recordReport, router]);
  const r = id ? reportIn(activity, id) : undefined;
  if (!id || !r) return null;

  const status = statusOfReport(activity, id), d = decisionOf(activity, id);
  const mine = jobs.filter((j) => j.of === no && j.state !== "ready");
  const facts: [string, string][] = [["Property", r.prop], ["Version", String(versionOf(id))], ["File", activity.uploads.find((u) => u.id === id)?.file ?? ""], ["Value stated in report", r.value ?? "Not found"]];
  return (
    <main className="main fade">
      <header className="ro" style={{ alignItems: "flex-end" }}>
        <div><button type="button" className="lnk" onClick={() => { router.push("/sent"); }}>Back to reports without an assignment</button><h1 className="h1">Report {no}</h1></div>
        {status === "Returned" && <UploadButton style={{ marginLeft: "auto" }} label="Upload corrected report" about={`This becomes the next version of report ${no}. The PDF must be for the same plot.`} busy={mine.some((j) => j.state !== "refused")} onSend={(file) => { uploadFiles([{ file, title: "" }], no); }} />}
      </header>
      <Milestones steps={valuerSteps(status)} />
      {mine.map((job) => <JobPanel key={job.key} job={job} dismiss={() => { dismiss(job.key); }} />)}
      <ValuerReport facts={facts} status={status} overdue={false} reason={reasonOf(status, d.reason)} r={r} d={d} />
    </main>
  );
}
