"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { StatusBadge } from "../../../../components/assignment-status.tsx";
import { Sheet } from "../../../../components/doc-workspace.tsx";
import { ExtractedPanel } from "../../../../components/extracted-panel.tsx";
import { useSession } from "../../../../components/session.tsx";
import { st } from "../../../../components/st.ts";
import { reportIn, versionOf } from "../../../../data/activity.ts";
import { sentReport, statusOfReport } from "../../../../data/assignments.ts";
import type { QuoteId } from "../../../../data/canvas.ts";
import { docOf } from "../../../../data/docs.ts";

const ZOOM = 0.9;

/** T42: the valuer's own report. It shows what was read from the PDF, and nothing of the bank's review. */
export default function SentReportPage(): React.JSX.Element | null {
  const router = useRouter();
  const { no } = useParams<{ no: string }>();
  const { activity, user, recordReport } = useSession();
  const id = sentReport(activity, user, no);
  const [quote, setQuote] = useState<QuoteId | null>("area"); // the value the panel opens on
  const pages = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(1);

  useEffect(() => { if (id) recordReport("Viewed report", id); else router.replace("/assignments"); }, [id, recordReport, router]);
  const r = id ? reportIn(activity, id) : undefined;
  if (!id || !r) return null;

  const status = statusOfReport(activity, id);
  /** How far an element of the page area starts below the top of that area. */
  const below = (area: HTMLElement, what: string): number => (area.querySelector(what)?.getBoundingClientRect().top ?? 0) - area.getBoundingClientRect().top;
  // Shows the quote, or the top of its page when there is none. Scrolls only the page area, not the screen.
  const show = (q: QuoteId | null, n: number): void => {
    setPage(n);
    const area = pages.current;
    if (area) area.scrollTop += q ? below(area, `[data-q="${q}"]`) - area.clientHeight * 0.4 : below(area, `[data-p="${n}"]`) - 12;
  };
  // The pages near the one on screen are drawn.
  const onScroll = (): void => {
    const area = pages.current;
    if (area) setPage(docOf(id).titles.reduce((seen, _, i) => (below(area, `[data-p="${i + 1}"]`) < area.clientHeight / 2 ? i + 1 : seen), 1));
  };
  const facts: [string, string][] = [["Version", String(versionOf(id))], ["File", activity.uploads.find((u) => u.id === id)?.file ?? ""], ["Value stated in report", r.value ?? "Not found"]];
  return (
    <main className="main fade">
      <header><button type="button" className="lnk" onClick={() => { router.push("/sent"); }}>Back to reports without an assignment</button><h1 className="h1">Report {no}</h1></header>
      <section className="pn" style={{ flex: "none" }} aria-label="Report">
        <div className="ro" style={{ paddingBottom: 10 }}><StatusBadge status={status} overdue={false} /></div>
        {facts.map(([name, value]) => <div key={name} className="kv"><span>{name}</span><strong style={{ overflowWrap: "anywhere" }}>{value}</strong></div>)}
        {status === "Returned" && <p role="note" style={{ marginTop: 10, overflowWrap: "anywhere" }}><strong>Returned by the bank:</strong> {activity.decisions[id]?.reason}</p>}
      </section>
      <div className="stage" style={{ flex: "1 0 560px" }}>
        <section className="doc" aria-label="Report document">
          <div className="scr" ref={pages} onScroll={onScroll} tabIndex={0} role="region" aria-label="Document pages">
            <div style={st("display: flex; flex-direction: column; align-items: center; gap: 20px; width: max-content; min-width: 100%; padding: 20px")}>
              {docOf(id).titles.map((_, i) => <Sheet key={i} id={id} n={i + 1} zoom={ZOOM} quote={quote} hidden={false} near={Math.abs(i + 1 - page) <= 2} />)}
            </div>
          </div>
        </section>
        <aside className="pan" aria-label="Values read from the report">
          <ExtractedPanel key={id} r={r} onScroll={() => undefined} onField={(q, p) => { setQuote(q); if (p) show(q, p); }} />
        </aside>
      </div>
    </main>
  );
}
