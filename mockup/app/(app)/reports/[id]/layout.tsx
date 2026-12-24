"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useSession } from "../../../../components/session.tsx";
import { Foot, Message } from "../../../../components/ui.tsx";
import { shownReports } from "../../../../data/activity.ts";

/** Stays in place while the tabs change, so opening a report is recorded once. */
export default function ReportLayout({ children }: { children: ReactNode }): React.JSX.Element {
  const { id } = useParams<{ id: string }>();
  const { activity, role, record } = useSession();
  const router = useRouter();
  const open = shownReports(activity).some((r) => r.id === id && !r.busy);
  useEffect(() => { if (open) record("Access", "Viewed report", `Report ${id}`); }, [open, id, record]);
  if (open || id !== "R1") return <>{children}</>;
  const canUpload = role !== "Auditor";
  return (
    <main className="main fade">
      <Message title="R1 is not uploaded yet" text={canUpload ? "Upload the sample report R1 first. It opens here when its checks have finished." : "A reviewer uploads the sample report R1 first."}>
        <button type="button" className="btn main1" onClick={() => { router.push(canUpload ? "/upload" : "/reports"); }}>{canUpload ? "Go to upload" : "Back to reports"}</button>
      </Message>
      <Foot />
    </main>
  );
}
