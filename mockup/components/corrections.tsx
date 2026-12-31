"use client";

import type { QuoteId, Report } from "../data/canvas.ts";
import { correctionsOf } from "../data/corrections.ts";
import type { Decision } from "../data/decisions.ts";
import { quoteOf } from "../data/docs.ts";
import { Badge, SeverityBadge } from "./ui.tsx";

/** T46: why the bank returned the report and what to correct, for the valuer. */
export function Corrections({ r, d, onQuote, note }: { r: Report; d: Decision; onQuote: (q: QuoteId) => void; note?: string }): React.JSX.Element {
  const list = correctionsOf(r, d);
  const place = (label: string, value: string, q?: QuoteId): React.JSX.Element => {
    const page = quoteOf(r.id, q)?.page;
    return q && page
      ? <button key={label + q} type="button" className="src" onClick={() => { onQuote(q); }}><span>{label}</span><strong>{value}</strong><span className="pt">Page {page}</span></button>
      : <div key={label} className="src"><span>{label}</span><strong>{value}</strong></div>;
  };
  return (
    <section className="pn" style={{ flex: "none" }} role="note" aria-label="What to correct">
      <h2>Returned by the bank</h2>
      <p style={{ marginTop: 8, overflowWrap: "anywhere" }}>{d.reason}</p>
      {note && <p className="mu s" style={{ marginTop: 8 }}>{note}</p>}
      {list.length > 0 && <h2 style={{ marginTop: 18 }}>What to correct</h2>}
      {list.map((c, i) => {
        const quote = quoteOf(r.id, c.q);
        return (
          <div key={i} style={{ padding: "14px 0", borderTop: i ? "1px solid var(--ln)" : undefined }}>
            <div className="ro" style={{ gap: 10 }}>{c.sev ? <SeverityBadge sev={c.sev} /> : <Badge kind="info" icon="●">Please explain</Badge>}<strong>{c.title}</strong>{c.rule && <span className="mu s">{c.rule}</span>}</div>
            <p style={{ marginTop: 6 }}>{c.text}</p>
            {(c.lines.length > 0 || quote) && <div className="co" style={{ gap: 6, marginTop: 8, maxWidth: 640 }}>{c.lines.length > 0 ? c.lines.map((line) => place(...line)) : quote && place(`“${quote.text}”`, "", c.q)}</div>}
          </div>
        );
      })}
    </section>
  );
}
