"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useSession } from "../../../../components/session.tsx";
import { Foot, Message } from "../../../../components/ui.tsx";
import { isOwnId, noOf, reportIn } from "../../../../data/activity.ts";

/** Stays in place while the tabs change, so opening a report is recorded once. */
export default function ReportLayout({ children }: { children: ReactNode }): React.JSX.Element {
  const { id } = useParams<{ id: string }>();
  const { activity, role, recordReport } = useSession();
  const router = useRouter();
  const found = reportIn(activity, id), open = !!found && !found.busy;
  useEffect(() => { if (open) recordReport("Viewed report", id); }, [open, id, recordReport]);
  const own = isOwnId(id);
  if (open || (id !== "R1" && !own)) return <>{children}</>;
  const canUpload = role !== "Auditor";
  return (
    <main className="main fade">
      <Message title={own ? `${noOf(id)} is not in this browser tab` : "R1 is not uploaded yet"} text={own ? "Uploaded files stay in the browser tab where they were uploaded, until it is closed or the demo is reset." : canUpload ? "Upload the sample report R1 first. It opens here when its checks have finished." : "A reviewer uploads the sample report R1 first."}>
        <button type="button" className="btn main1" onClick={() => { router.push(canUpload ? "/upload" : "/reports"); }}>{canUpload ? "Go to upload" : "Back to reports"}</button>
      </Message>
      <Foot />
    </main>
  );
}
