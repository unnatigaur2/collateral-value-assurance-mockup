import { notFound } from "next/navigation";
import { ReportScreen } from "../../../../../components/report-screen.tsx";
import { TABS } from "../../../../../components/tabs.ts";
import { report } from "../../../../../data/canvas.ts";

export default async function Page({ params, searchParams }: { params: Promise<{ id: string; tab: string }>; searchParams: Promise<{ finding?: string; state?: string }> }): Promise<React.JSX.Element> {
  const { id, tab } = await params;
  const { finding, state } = await searchParams;
  const r = report(id);
  const known = TABS.find((t) => t.slug === tab);
  if (!r || r.busy || !known) notFound();
  return <ReportScreen key={`${id}-${tab}-${state ?? ""}`} r={r} tab={known.slug} finding={finding} state={state === "loading" || state === "error" ? state : "normal"} />;
}
