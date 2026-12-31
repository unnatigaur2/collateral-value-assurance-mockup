"use client";

import { useImperativeHandle, useRef, useState } from "react";
import type { QuoteId, Report } from "../data/canvas.ts";
import { docOf, quoteOf } from "../data/docs.ts";
import { Sheet } from "./doc-workspace.tsx";
import { ExtractedPanel } from "./extracted-panel.tsx";
import { st } from "./st.ts";

const ZOOM = 0.9;

/** Lets the list of corrections point at a place in the pages. */
export interface OwnReportHandle { show: (q: QuoteId) => void }

/** The pages of the valuer's own PDF beside the values read from it. Nothing of the bank's review. */
export function OwnReport({ r, ref }: { r: Report; ref?: React.Ref<OwnReportHandle> }): React.JSX.Element {
  const id = r.id;
  const [quote, setQuote] = useState<QuoteId | null>("area"); // the value the panel opens on
  const [picked, setPicked] = useState<{ q: QuoteId }>(); // chosen in the list of corrections
  const pages = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(1);
  const stage = useRef<HTMLDivElement>(null);

  /** How far an element of the page area starts below the top of that area. */
  const below = (area: HTMLElement, what: string): number => (area.querySelector(what)?.getBoundingClientRect().top ?? 0) - area.getBoundingClientRect().top;
  // Shows the quote, or the top of its page when there is none. Scrolls only the page area, not the screen.
  const show = (q: QuoteId | null, n: number): void => {
    setPage(n);
    const area = pages.current;
    if (area) area.scrollTop += q ? below(area, `[data-q="${q}"]`) - area.clientHeight * 0.4 : below(area, `[data-p="${n}"]`) - 12;
  };
  // Scrolls only the main area: the side menu stays in place.
  const toStage = (): void => {
    const main = stage.current?.closest(".main");
    if (main && stage.current) main.scrollTop += stage.current.getBoundingClientRect().top - main.getBoundingClientRect().top - 24;
  };
  useImperativeHandle(ref, () => ({ show: (q) => { setQuote(q); setPicked({ q }); show(q, quoteOf(id, q)?.page ?? 1); toStage(); } }));
  // The pages near the one on screen are drawn.
  const onScroll = (): void => {
    const area = pages.current;
    if (area) setPage(docOf(id).titles.reduce((seen, _, i) => (below(area, `[data-p="${i + 1}"]`) < area.clientHeight / 2 ? i + 1 : seen), 1));
  };
  return (
    <div className="stage" ref={stage} style={{ flex: "1 0 560px" }}>
      <section className="doc" aria-label="Report document">
        <div className="scr" ref={pages} onScroll={onScroll} tabIndex={0} role="region" aria-label="Document pages">
          <div style={st("display: flex; flex-direction: column; align-items: center; gap: 20px; width: max-content; min-width: 100%; padding: 20px")}>
            {docOf(id).titles.map((_, i) => <Sheet key={i} id={id} n={i + 1} zoom={ZOOM} quote={quote} hidden={false} near={Math.abs(i + 1 - page) <= 2} />)}
          </div>
        </div>
      </section>
      <aside className="pan" aria-label="Values read from the report">
        <ExtractedPanel key={id} r={r} picked={picked} onScroll={() => undefined} onField={(q, p) => { setQuote(q); if (p) show(q, p); }} />
      </aside>
    </div>
  );
}
