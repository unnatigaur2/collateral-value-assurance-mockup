"use client";

import { useState } from "react";
import type { QuoteId, Report } from "../data/canvas.ts";
import { fieldsOf, type Field } from "../data/fields.ts";
import { Badge, Seg } from "./ui.tsx";

const LOOK: Record<Field["state"], [kind: string, icon: string, text: string]> = {
  v: ["ok", "✓", "Verified"], u: ["amber", "◆", "Unverified"], n: ["no", "–", "Not found"],
};
const WHY: Partial<Record<Field["state"], string>> = {
  u: "The quote could not be matched to page 8, so this value is not used in calculations. A check that needs it reads “Not checked — input needs confirmation”.",
  n: "The report does not give this value.",
};

export function ExtractedPanel({ r, onField, onScroll }: { r: Report; onField: (q: QuoteId | null, page: number) => void; onScroll: () => void }): React.JSX.Element {
  const fields = fieldsOf(r);
  const [show, setShow] = useState<"all" | "open">("all");
  const [selected, setSelected] = useState((r.own ? undefined : fields.find((f) => f.q === "bua")?.name) ?? fields.find((f) => f.q === "area")?.name ?? "");
  const open = fields.filter((f) => f.state !== "v");
  const list = show === "all" ? fields : open;
  return (
    <>
      <div className="ro" style={{ flex: "none", padding: "12px 16px", borderBottom: "1px solid var(--ln)" }}>
        <Seg label="Fields shown" value={show} options={[["all", `All ${fields.length}`], ["open", `Needs a look ${open.length}`]]} onPick={setShow} />
      </div>
      <div className="scr" onScroll={onScroll}>
        {[...new Set(list.map((f) => f.group))].map((group) => (
          <section key={group}>
            <h2 style={{ padding: "18px 20px 8px" }}>{group}</h2>
            {list.filter((f) => f.group === group).map((f) => {
              const on = selected === f.name;
              const [kind, icon, text] = LOOK[f.state];
              const why = f.why ?? WHY[f.state];
              return (
                <div key={f.name} className={on ? "it on" : "it"}>
                  <button type="button" className="ih" style={{ gap: 2 }} aria-pressed={on} onClick={() => { setSelected(f.name); onField(f.q, f.page); }}>
                    <span className="ro" style={{ width: "100%" }}><span className="mu">{f.name}</span><span className="end"><Badge kind={kind} icon={icon}>{text}</Badge></span></span>
                    <span className="ro" style={{ width: "100%" }}><strong style={{ fontSize: 18 }}>{f.value}</strong><span className="mu b s end">{f.page ? `Page ${f.page}` : ""}</span></span>
                  </button>
                  {on && <div className="det s" style={{ padding: "0 20px 14px" }}>{f.quote && <p className="rd">“{f.quote}”</p>}{why && <p style={{ paddingTop: 8 }}>{why}</p>}</div>}
                </div>
              );
            })}
          </section>
        ))}
        <p className="mu s" style={{ padding: "14px 20px" }}>Every value keeps its page and its quote. Values that could not be verified are not used in calculations.</p>
      </div>
    </>
  );
}
