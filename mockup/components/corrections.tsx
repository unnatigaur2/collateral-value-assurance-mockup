"use client";

import type { QuoteId } from "../data/canvas.ts";
import type { Correction } from "../data/corrections.ts";
import { quoteOf } from "../data/docs.ts";
import { Badge, SeverityBadge } from "./ui.tsx";

/** T46: what the valuer should correct in report `id`. A place in the report opens its quote. */
export function CorrectionList({ id, list, onQuote }: { id: string; list: Correction[]; onQuote: (q: QuoteId) => void }): React.JSX.Element {
  const place = (label: string, value: string, q?: QuoteId): React.JSX.Element => {
    const page = quoteOf(id, q)?.page;
    return q && page
      ? <button key={label + q} type="button" className="src" onClick={() => { onQuote(q); }}><span>{label}</span><strong>{value}</strong><span className="pt">Page {page}</span></button>
      : <div key={label} className="src"><span>{label}</span><strong>{value}</strong></div>;
  };
  return (
    <ol style={{ listStyle: "none" }}>
      {list.map((c, i) => {
        const quote = quoteOf(id, c.q);
        return (
          <li key={i} style={{ padding: "14px 0", borderTop: i ? "1px solid var(--ln)" : undefined }}>
            <div className="ro" style={{ gap: 10 }}>{c.sev ? <SeverityBadge sev={c.sev} /> : <Badge kind="info" icon="●">Please explain</Badge>}<strong>{c.title}</strong>{c.rule && <span className="mu s">{c.rule}</span>}</div>
            <p style={{ marginTop: 6 }}>{c.text}</p>
            {(c.lines.length > 0 || quote) && <div className="co" style={{ gap: 6, marginTop: 8, maxWidth: 640 }}>{c.lines.length > 0 ? c.lines.map((line) => place(...line)) : quote && place(`“${quote.text}”`, "", c.q)}</div>}
          </li>
        );
      })}
    </ol>
  );
}
