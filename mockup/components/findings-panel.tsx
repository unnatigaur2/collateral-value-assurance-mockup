"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { FEED, GROUP, SEV, count, type Finding, type QuoteId, type Report, type Severity } from "../data/canvas.ts";
import { quoteOf } from "../data/docs.ts";
import { FindingArt, hasFlow } from "./finding-art.tsx";
import { TABS, TAB_OF } from "./tabs.ts";
import { Seg, SeverityBadge } from "./ui.tsx";

interface Props { r: Report; selected: string; quote: QuoteId | null; onFinding: (rule: string) => void; onQuote: (q: QuoteId) => void; onScroll: () => void }

export function FindingsPanel({ r, selected, quote, onFinding, onQuote, onScroll }: Props): React.JSX.Element {
  const list = useRef<HTMLDivElement>(null);
  const [sev, setSev] = useState<"all" | Severity>("all");
  const [group, setGroup] = useState("");
  const shownFor = (s: "all" | Severity, g: string): Finding[] => r.f.filter((f) => (s === "all" || f.sev === s) && (!g || f.rule.startsWith(g)));
  const shown = shownFor(sev, group);
  const at = shown.findIndex((f) => f.rule === selected);

  function filter(s: "all" | Severity, g: string): void {
    setSev(s);
    setGroup(g);
    const next = shownFor(s, g);
    if (next[0] && !next.some((f) => f.rule === selected)) onFinding(next[0].rule);
  }
  function step(by: number, focus = false): void {
    const f = shown[Math.max(0, Math.min(shown.length - 1, at + by))];
    if (!f) return;
    onFinding(f.rule);
    setTimeout(() => {
      const box = list.current, button = box?.querySelector<HTMLElement>(`[data-f="${f.rule}"]`);
      if (!box || !button) return;
      if (focus) button.focus({ preventScroll: true });
      box.scrollTop += button.getBoundingClientRect().top - box.getBoundingClientRect().top;
    }, 0);
  }

  const options: ["all" | Severity, string, string][] = [
    ["all", `All ${r.f.length}`, "All findings"],
    ["red", `▲ ${count(r, "red")}`, "Red findings"],
    ["amber", `◆ ${count(r, "amber")}`, "Amber findings"],
  ];
  if (count(r, "info")) options.push(["info", `● ${count(r, "info")}`, "Info findings"]);

  return (
    <>
      <p className="sr" aria-live="polite">{at >= 0 ? `${selected} selected${quote ? `, page ${quoteOf(r.id, quote)?.page}` : ""}` : ""}</p>
      <div className="ro" style={{ flex: "none", padding: "12px 16px", borderBottom: "1px solid var(--ln)", gap: 8 }}>
        <Seg label="Severity" value={sev} options={options} onPick={(s) => { filter(s, group); }} />
        <label className="sr" htmlFor="fr">Rule group</label>
        <select id="fr" className="fld" style={{ flex: "1 1 110px", minWidth: 0 }} value={group} onChange={(e) => { filter(sev, e.target.value); }}>
          <option value="">All rules</option>
          {[...new Set(r.f.map((f) => f.rule.slice(0, 2)))].map((g) => <option key={g} value={g}>{g} {GROUP[g]}</option>)}
        </select>
      </div>
      <div className="scr" ref={list} onScroll={onScroll} onKeyDown={(e) => {
        if (!(e.target instanceof HTMLElement) || !e.target.dataset["f"]) return;
        if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); step(e.key === "ArrowDown" ? 1 : -1, true); }
      }}>
        {!shown.length && <div className="co" style={{ padding: "28px 20px", alignItems: "flex-start" }}><h2>No findings match</h2><button type="button" className="btn" onClick={() => { filter("all", ""); }}>Clear filters</button></div>}
        {shown.map((f) => <Item key={f.rule} r={r} f={f} on={f.rule === selected} quote={quote} pick={() => { onFinding(f.rule); }} onQuote={onQuote} />)}
        <p className="mu s" style={{ padding: "14px 20px" }}>Findings are flagged for reviewer decision. Review checklist (starter set, to be validated by your team).</p>
      </div>
      <div className="ro" style={{ flex: "none", padding: "11px 16px", borderTop: "1px solid var(--ln)" }}>
        <span className="mu b">{shown.length ? `${at + 1} of ${shown.length}` : "None"}</span>
        <button type="button" className="btn end" disabled={at <= 0} onClick={() => { step(-1); }}>Previous</button>
        <button type="button" className="btn lime" disabled={at < 0 || at >= shown.length - 1} onClick={() => { step(1); }}>Next finding</button>
      </div>
    </>
  );
}

function Item({ r, f, on, quote, pick, onQuote }: { r: Report; f: Finding; on: boolean; quote: QuoteId | null; pick: () => void; onQuote: (q: QuoteId) => void }): React.JSX.Element {
  const router = useRouter();
  const group = f.rule.slice(0, 2);
  const own = quoteOf(r.id, f.q);
  const note = group === "BM" && f.rule !== "BM-NA" ? "Reference range, not a valuation." : f.note;
  const feed = f.feed ?? FEED[group];
  const tab = TABS.find((t) => t.slug === TAB_OF[group]);
  const linked = group === "RC" || group === "VR" || group === "GV" || group === "BM";
  return (
    <article className={on ? "it on" : "it"}>
      <button type="button" className="ih" data-f={f.rule} aria-expanded={on} onClick={pick}>
        <span className="ro s" style={{ width: "100%", gap: 8 }}><SeverityBadge sev={f.sev} text={SEV[f.sev][1]} /><span className="mu">{f.rule}, {GROUP[group]}</span><span className="mu b end">{own ? `Page ${own.page}` : ""}</span></span>
        <span style={{ fontSize: 19, lineHeight: 1.25, fontWeight: 700, letterSpacing: "-.01em" }}>{f.title}</span>
      </button>
      {on && (
        <div className="bd det">
          <p>{f.text}</p>
          <FindingArt id={r.id} rule={f.rule} quote={quote} onQuote={onQuote} />
          {f.src && !hasFlow(r.id, f.rule) && <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>{f.src.map(([label, value, q]) => <button key={q} type="button" className={quote === q ? "src on" : "src"} aria-pressed={quote === q} onClick={() => { onQuote(q); }}><span>{label}</span><strong>{value}</strong><span className="pt">Page {quoteOf(r.id, q)?.page}</span></button>)}</div>}
          {f.q && own && !f.src && <button type="button" className={quote === f.q ? "src on" : "src"} aria-pressed={quote === f.q} onClick={() => { onQuote(f.q ?? ""); }}><span>“{own.text}”</span><span className="pt">Page {own.page}</span></button>}
          {note && <p className="mu s">{note}</p>}
          {feed && <p className="feed">Simulated feed — {feed} format</p>}
          {linked && tab && <button type="button" className="btn" style={{ alignSelf: "flex-start" }} onClick={() => { router.push(`/reports/${r.id}/${tab.slug}`); }}>Open {tab.name.toLowerCase()}</button>}
        </div>
      )}
    </article>
  );
}
