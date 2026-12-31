"use client";

import { useRef, useState } from "react";
import type { QuoteId, Report } from "../data/canvas.ts";
import { docOf } from "../data/docs.ts";
import { Sheet } from "./doc-workspace.tsx";
import { ExtractedPanel } from "./extracted-panel.tsx";
import { st } from "./st.ts";

const ZOOM = 0.9;

/** The pages of the valuer's own PDF beside the values read from it. Nothing of the bank's review. */
export function OwnReport({ r }: { r: Report }): React.JSX.Element {
  const id = r.id;
  const [quote, setQuote] = useState<QuoteId | null>("area"); // the value the panel opens on
  const pages = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(1);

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
  return (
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
  );
}
