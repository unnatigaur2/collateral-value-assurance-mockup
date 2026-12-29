import type { Status } from "../data/assignments.ts";
import { Badge } from "./ui.tsx";

const LOOK: Record<Status, [string, string]> = { Assigned: ["no", "–"], Submitted: ["info", "●"], "Under review": ["info", "●"], Returned: ["amber", "◆"], Approved: ["ok", "✓"] };

export function StatusBadge({ status, overdue }: { status: Status; overdue: boolean }): React.JSX.Element {
  if (overdue) return <Badge kind="red" icon="▲">Overdue</Badge>;
  const [kind, icon] = LOOK[status];
  return <Badge kind={kind} icon={icon}>{status}</Badge>;
}
