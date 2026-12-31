"use client";

import { useEffect, useRef, useState } from "react";
import type { QuoteId, Report } from "../data/canvas.ts";
import type { Correction } from "../data/corrections.ts";
import { docOf, quoteOf } from "../data/docs.ts";
import { CorrectionList } from "./corrections.tsx";
import { Sheet } from "./doc-workspace.tsx";
import { ExtractedPanel } from "./extracted-panel.tsx";
import { st } from "./st.ts";
import { Seg } from "./ui.tsx";

const ZOOM = 0.9;

/** The pages of the valuer's own PDF beside what to correct, if the bank returned it, and the values read from it. */
export function OwnReport({ r, list, pick }: { r: Report; list: Correction[]; pick?: { q: QuoteId } }): React.JSX.Element {
  const id = r.id;
  const [quote, setQuote] = useState<QuoteId | null>("area"); // the value the panel opens on
  const [picked, setPicked] = useState<{ q: QuoteId }>(); // chosen in the list of corrections
  const pages = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(1);
  const [side, setSide] = useState<"findings" | "values">(list.length ? "findings" : "values");

  /** How far an element of the page area starts below the top of that area. */
  const below = (area: HTMLElement, what: string): number => (area.querySelector(what)?.getBoundingClientRect().top ?? 0) - area.getBoundingClientRect().top;
  // Shows the quote, or the top of its page when there is none. Scrolls only the page area, not the screen.
  const show = (q: QuoteId | null, n: number): void => {
    setPage(n);
    const area = pages.current;
    if (area) area.scrollTop += q ? below(area, `[data-q="${q}"]`) - area.clientHeight * 0.4 : below(area, `[data-p="${n}"]`) - 12;
  };
  const choose = (q: QuoteId): void => { setQuote(q); setPicked({ q }); show(q, quoteOf(id, q)?.page ?? 1); };
  // Opens at the place chosen before the document was shown.
  const first = useRef(pick);
  useEffect(() => { if (first.current) choose(first.current.q); first.current = undefined; }); // once, after the pages are laid out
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
      <aside className="pan" aria-label="About the report">
        {list.length > 0 && <div style={{ flex: "none", padding: "12px 16px", borderBottom: "1px solid var(--ln)" }}><Seg label="Show beside the pages" value={side} options={[["findings", `Findings ${list.length}`], ["values", "Values read"]]} onPick={setSide} /></div>}
        {side === "findings" && <div className="scr" style={{ padding: "0 20px" }}><CorrectionList id={id} list={list} onQuote={choose} /></div>}
        <div style={{ display: side === "values" ? "contents" : "none" }}>
        <ExtractedPanel key={id} r={r} picked={picked} onScroll={() => undefined} onField={(q, p) => { setQuote(q); if (p) show(q, p); }} />
        </div>
      </aside>
    </div>
  );
}
