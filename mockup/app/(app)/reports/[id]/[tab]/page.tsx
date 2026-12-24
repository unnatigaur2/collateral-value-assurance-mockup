import { notFound } from "next/navigation";
import { ReportScreen } from "../../../../../components/report-screen.tsx";
import { TABS } from "../../../../../components/tabs.ts";
import { isOwnId } from "../../../../../data/activity.ts";
import { report } from "../../../../../data/canvas.ts";

export default async function Page({ params, searchParams }: { params: Promise<{ id: string; tab: string }>; searchParams: Promise<{ finding?: string; state?: string }> }): Promise<React.JSX.Element> {
  const { id, tab } = await params;
  const { finding, state } = await searchParams;
  const r = report(id);
  const known = TABS.find((t) => t.slug === tab);
  // The server does not know the user's own reports: they exist only in the browser tab.
  if (!known || (r ? r.busy : !isOwnId(id))) notFound();
  return <ReportScreen key={`${id}-${tab}-${state ?? ""}`} id={id} tab={known.slug} finding={finding} state={state === "loading" || state === "error" ? state : "normal"} />;
}
