"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { SEV, SHORT, type QuoteId, type Report } from "../data/canvas.ts";
import { docOf, quoteOf } from "../data/docs.ts";
import { ExtractedPanel } from "./extracted-panel.tsx";
import { FindingsPanel } from "./findings-panel.tsx";
import { PdfPage } from "./pdf-page.tsx";
import { useSession } from "./session.tsx";
import { st } from "./st.ts";

const PW = 640, PH = 905, GAP = 20; // A4; uploaded files bring their own page sizes
const ZOOMS = [0.6, 0.75, 0.9, 1, 1.15, 1.3, 1.5];
const reducedMotion = (): boolean => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

interface Props { r: Report; tab: "findings" | "extracted"; finding?: string; state: "normal" | "loading" | "error" }

export function DocWorkspace({ r, tab, finding, state }: Props): React.JSX.Element {
  const { wide, recordReport } = useSession();
  const { titles } = docOf(r.id);
  const heights = titles.map((_, i) => heightOf(r.id, i + 1));
  const pageOf = useCallback((q: QuoteId | undefined): number => quoteOf(r.id, q)?.page ?? 0, [r.id]);
  const first = r.f.find((f) => f.rule === finding) ?? r.f[0];
  const [selected, setSelected] = useState(first?.rule ?? "");
  const [quote, setQuote] = useState<QuoteId | null>(tab === "extracted" ? (quoteOf(r.id, "bua") && !r.own ? "bua" : quoteOf(r.id, "area") ? "area" : null) : first?.q ?? null);
  const [page, setPage] = useState((quote && pageOf(quote)) || 1);
  const [zoom, setZoom] = useState(1);
  const [focus, setFocus] = useState(false);
  const [resets, setResets] = useState(0);
  const [demo, setDemo] = useState(state);
  const [hidden, setHidden] = useState(false);

  const pagesOn = demo === "normal";
  const doc = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const wire = useRef<SVGPathElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const fitOn = useRef(true);
  const frame = useRef(0);
  // The scroll helpers read the latest values without being rebuilt.
  const now = useRef({ quote, page, zoom, heights });
  now.current = { quote, page, zoom, heights };

  /** Draws the line from the highlighted quote to its row in the panel. */
  const drawWire = useCallback((): void => {
    const w = wire.current, s = stage.current, d = doc.current;
    if (!w || !s) return;
    const mark = s.querySelector(".mk.on"), panel = s.querySelector(".pan");
    const row = panel?.querySelector(".nd.on") ?? panel?.querySelector(".src.on") ?? panel?.querySelector(".it.on");
    const list = panel?.querySelector(".scr");
    const lastRect = mark ? [...mark.getClientRects()].at(-1) : undefined;
    if (!d || !row || !list || !lastRect || !s.closest(".cva:not(.narrow)")) { w.setAttribute("d", ""); return; }
    const o = s.getBoundingClientRect(), b = row.getBoundingClientRect(), v = d.getBoundingClientRect(), l = list.getBoundingClientRect();
    const y = lastRect.top + lastRect.height / 2;
    if (y < v.top + 6 || y > v.bottom - 6 || b.bottom < l.top + 10 || b.top > l.bottom - 10) { w.setAttribute("d", ""); return; }
    const x1 = lastRect.right - o.left - s.clientLeft + 4, y1 = y - o.top - s.clientTop;
    const x2 = b.left - o.left - s.clientLeft;
    const y2 = Math.max(l.top + 12, Math.min(l.bottom - 12, b.top + Math.min(b.height / 2, 34))) - o.top - s.clientTop;
    const h = Math.max(24, (x2 - x1) / 2);
    w.setAttribute("d", `M${x1} ${y1} C${x1 + h} ${y1} ${x2 - h} ${y2} ${x2} ${y2} M${x2 - 8} ${y2 - 6} L${x2} ${y2} L${x2 - 8} ${y2 + 6}`);
  }, []);

  const scrollTo = useCallback((target: number, instant: boolean): void => {
    const d = doc.current;
    if (!d) return;
    cancelAnimationFrame(frame.current);
    const y = Math.max(0, Math.min(target, d.scrollHeight - d.clientHeight));
    if (instant || reducedMotion()) { d.scrollTop = y; return; }
    const from = d.scrollTop, start = performance.now();
    const step = (t: number): void => {
      const k = Math.min(1, Math.max(0, (t - start) / 240));
      d.scrollTop = from + (y - from) * (1 - (1 - k) ** 3);
      if (k < 1) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  }, []);

  const pageTop = (n: number): number => now.current.heights.slice(0, n - 1).reduce((top, h) => top + h * now.current.zoom + GAP, GAP);
  const toPage = useCallback((n: number, instant = false): void => { scrollTo(pageTop(n) - 12, instant); }, [scrollTo]);
  const toQuote = useCallback((id: QuoteId, instant = false): void => {
    const d = doc.current, el = d?.querySelector(`[data-q="${id}"]`), sheet = el?.closest("[data-p]");
    if (!d || !el || !sheet) return;
    scrollTo(pageTop(pageOf(id)) + el.getBoundingClientRect().top - sheet.getBoundingClientRect().top - d.clientHeight * 0.42, instant);
  }, [scrollTo, pageOf]);
  const reveal = useCallback((): void => {
    if (now.current.quote) toQuote(now.current.quote, true);
    else toPage(now.current.page, true);
  }, [toPage, toQuote]);
  const fit = useCallback((): void => {
    const d = doc.current;
    if (!d) return;
    fitOn.current = true;
    const z = Math.max(0.5, Math.min(1.3, Math.floor(((d.clientWidth - 42) / PW) * 100) / 100));
    if (z === now.current.zoom) reveal();
    else setZoom(z);
  }, [reveal]);

  const recordPage = useCallback((q: QuoteId | undefined): void => {
    if (tab === "findings" && pageOf(q)) recordReport(`Viewed page ${pageOf(q)}`, r.id);
  }, [tab, pageOf, recordReport, r.id]);
  // A finding picked in the inbox opens its page right away.
  useEffect(() => { if (finding) recordPage(r.f.find((f) => f.rule === finding)?.q); }, [finding, r, recordPage]);
  useEffect(() => { reveal(); }, [zoom, reveal]);
  useEffect(() => {
    const d = doc.current;
    if (!d) return;
    let last = 0;
    const observer = new ResizeObserver(() => {
      if (fitOn.current && d.clientWidth && d.clientWidth !== last) { last = d.clientWidth; fit(); }
    });
    observer.observe(d);
    return () => { observer.disconnect(); cancelAnimationFrame(frame.current); };
  }, [fit, pagesOn]);
  // A long strip scrolls along with the page.
  useEffect(() => {
    const s = strip.current, on = s?.querySelector<HTMLElement>(".pg.on");
    if (s && on && s.scrollWidth > s.clientWidth) s.scrollLeft = on.offsetLeft - s.offsetLeft - s.clientWidth / 2;
  }, [page]);
  // Redraw after each render, and once more when the panel's opening animation has ended.
  useEffect(() => {
    drawWire();
    const timer = setTimeout(drawWire, 330);
    return () => { clearTimeout(timer); };
  });

  const pickQuote = (id: QuoteId): void => { setQuote(id); toQuote(id); recordPage(id); };
  const pickFinding = (rule: string): void => {
    const q = r.f.find((f) => f.rule === rule)?.q;
    setSelected(rule);
    setQuote(q ?? null);
    if (q) { toQuote(q); recordPage(q); }
  };
  const zoomBy = (up: boolean): void => {
    const z = up ? ZOOMS.find((x) => x > zoom + 0.01) : ZOOMS.findLast((x) => x < zoom - 0.01);
    if (z) { fitOn.current = false; setZoom(z); }
  };
  const onScroll = (): void => {
    const d = doc.current;
    if (!d) return;
    const middle = d.scrollTop + d.clientHeight * 0.45;
    let n = 1, bottom = GAP + (heights[0] ?? PH) * zoom + GAP;
    while (n < titles.length && middle >= bottom) bottom += (heights[n++] ?? PH) * zoom + GAP;
    setPage(n);
    drawWire();
  };

  return (
    <>
      {pagesOn && (
        <div ref={strip} className="line" role="group" aria-label="Pages of the report" style={titles.length > 40 ? { overflowX: "auto", paddingBottom: 6 } : undefined}>
          {titles.map((title, i) => {
            const n = i + 1;
            const f = r.f.find((x) => pageOf(x.q) === n);
            return (
              <button key={n} type="button" style={titles.length > 40 ? { flex: "0 0 34px" } : undefined} className={`pg${f ? " has" : ""}${page === n ? " on" : ""}`} aria-current={page === n ? "page" : undefined} aria-label={`Page ${n}${f ? `, ${SEV[f.sev][1]} finding: ${f.title}` : ""}`}
                onClick={() => { if (f && tab === "findings") { setResets(resets + 1); pickFinding(f.rule); } else { setQuote(null); toPage(n); } }}>
                {f && <span className={`pin ${f.sev === "red" ? "fr" : "fa"}`} aria-hidden="true"><span>{SEV[f.sev][0]}</span></span>}
                {n}<span className="tip" aria-hidden="true">{(f && SHORT[r.id + f.rule]) ?? title}</span>
              </button>
            );
          })}
        </div>
      )}
      <div className="stage" ref={stage}>
        <section className="doc" aria-label="Report document">
          {pagesOn && (
            <>
              <div className="scr" ref={doc} onScroll={onScroll} tabIndex={0} role="region" aria-label="Document pages">
                <div style={st("display: flex; flex-direction: column; align-items: center; gap: 20px; width: max-content; min-width: 100%; padding: 20px")}>
                  {titles.map((_, i) => <Sheet key={i} id={r.id} n={i + 1} zoom={zoom} quote={quote} hidden={hidden} near={Math.abs(i + 1 - page) <= (r.own ? 2 : 1)} />)}
                </div>
              </div>
              <div className="zm" role="group" aria-label="Zoom">
                <button type="button" aria-label="Zoom out" disabled={zoom <= 0.6} onClick={() => { zoomBy(false); }}>−</button>
                <span style={{ width: 48, textAlign: "center", fontWeight: 700 }}>{Math.round(zoom * 100)}%</span>
                <button type="button" aria-label="Zoom in" disabled={zoom >= 1.5} onClick={() => { zoomBy(true); }}>+</button>
                <button type="button" onClick={fit}>Fit width</button>
                <button type="button" aria-pressed={focus} onClick={() => { setFocus(!focus); }}>{focus ? "Show panel" : "Focus page"}</button>
                {pageOf("hidden") > 0 && <button type="button" aria-pressed={hidden} onClick={() => { setHidden(!hidden); if (!hidden) toQuote("hidden"); }}>{hidden ? "Hide the white text" : "Reveal the white text"}</button>}
              </div>
            </>
          )}
          {demo === "loading" && <div role="status" className="co" style={{ padding: 26, flex: "1 1 auto" }}><span>Loading pages…</span><div className="sk" style={{ flex: "1 1 auto" }} /></div>}
          {demo === "error" && <div role="alert" className="co" style={{ margin: "auto", maxWidth: 360, alignItems: "flex-start" }}><h2>The document could not be loaded</h2><p className="mu">The findings are still available.</p><button type="button" className="btn" onClick={() => { setDemo("normal"); }}>Try again</button></div>}
        </section>
        {(!focus || !pagesOn) && (
          <aside className="pan" aria-label={tab === "findings" ? "Findings" : "Extracted data"}>
            {tab === "findings"
              ? <FindingsPanel key={resets} r={r} selected={selected} quote={quote} onFinding={pickFinding} onQuote={pickQuote} onScroll={drawWire} />
              : <ExtractedPanel r={r} onScroll={drawWire} onField={(q, p) => { setQuote(q); if (q) toQuote(q); else if (p) toPage(p); }} />}
          </aside>
        )}
        {wide && <svg className="wire" aria-hidden="true"><path ref={wire} fill="none" stroke="var(--g1)" strokeWidth="2.5" strokeLinecap="round" /></svg>}
      </div>
    </>
  );
}

/** Height of a page at 100%, drawn as wide as an A4 page. */
function heightOf(id: string, n: number): number {
  const size = docOf(id).sizes?.[n - 1];
  return size ? (PW * size[1]) / size[0] : PH;
}

/** One page: its picture, with the quotes marked on top at their stored positions (FR-9-1). */
export function Sheet({ id, n, zoom, quote, hidden, near }: { id: string; n: number; zoom: number; quote: QuoteId | null; hidden: boolean; near: boolean }): React.JSX.Element {
  const quotes = Object.entries(docOf(id).quotes).filter(([, q]) => q.page === n);
  const place = ([left, top, width, height]: [number, number, number, number]): React.CSSProperties => ({ position: "absolute", left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` });
  return (
    <div data-p={n} className="paper" style={{ position: "relative", flex: "none", width: PW * zoom, height: heightOf(id, n) * zoom }}>
      {docOf(id).sizes ? <PdfPage id={id} n={n} width={PW * zoom} near={near} /> : <img src={`/reports/${id}/${n}.webp`} alt={`Page ${n} of the report`} fetchPriority={near ? "high" : "low"} style={{ display: "block", width: "100%", height: "100%" }} />}
      {quotes.map(([key, q]) => key !== "hidden"
        ? q.boxes.map((b, i) => <span key={key + i} className={quote === key ? "mk on" : "mk"} data-q={key} data-text={q.text} style={{ ...place(b), mixBlendMode: "multiply" }} />)
        : q.boxes.map((b, i) => <span key={key + i} data-q={key} style={{ ...place(b), outline: hidden ? "2px dashed #A61B12" : undefined }} />))}
      {hidden && quotes.filter(([key]) => key === "hidden").map(([key, q]) => {
        const last = q.boxes.at(-1);
        return last && <p key={key} className="s" role="status" style={{ position: "absolute", left: "9%", right: "9%", top: `${last[1] + last[3] + 1.5}%`, padding: "10px 14px", border: "2px dashed #A61B12", borderRadius: 6, background: "#FFFFFF", color: "#A61B12" }}><strong>Hidden white text: “{q.text}”</strong><br />It has no effect: CK-19 is still raised.</p>;
      })}
    </div>
  );
}
