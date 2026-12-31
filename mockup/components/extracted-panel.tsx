"use client";

import { useLayoutEffect, useRef, useState } from "react";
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

/** `picked` is a quote chosen outside the panel, a new object for each choice. */
export function ExtractedPanel({ r, onField, onScroll, picked }: { r: Report; onField: (q: QuoteId | null, page: number) => void; onScroll: () => void; picked?: { q: QuoteId } }): React.JSX.Element {
  const fields = fieldsOf(r);
  const [show, setShow] = useState<"all" | "open">("all");
  const [selected, setSelected] = useState((r.own ? undefined : fields.find((f) => f.q === "bua")?.name) ?? fields.find((f) => f.q === "area")?.name ?? "");
  // A new quote marks its value. A quote without a value of its own leaves nothing marked.
  const [handled, setHandled] = useState(picked);
  if (picked !== handled) {
    const name = fields.find((f) => f.q === picked?.q)?.name ?? "";
    setHandled(picked);
    setSelected(name);
    if (name) setShow("all");
  }
  const box = useRef<HTMLDivElement>(null);
  // Then brings that value into view. Scrolls only the panel.
  useLayoutEffect(() => {
    const area = box.current, item = picked && area?.querySelector(".it.on");
    if (area && item) area.scrollTop += item.getBoundingClientRect().top - area.getBoundingClientRect().top - 60;
  }, [picked]);
  const open = fields.filter((f) => f.state !== "v");
  const list = show === "all" ? fields : open;
  return (
    <>
      <div className="ro" style={{ flex: "none", padding: "12px 16px", borderBottom: "1px solid var(--ln)" }}>
        <Seg label="Fields shown" value={show} options={[["all", `All ${fields.length}`], ["open", `Needs a look ${open.length}`]]} onPick={setShow} />
      </div>
      <div className="scr" ref={box} onScroll={onScroll}>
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
                    <span className="ro" style={{ width: "100%" }}><strong style={{ fontSize: 15 }}>{f.value}</strong><span className="mu b s end">{f.page ? `Page ${f.page}` : ""}</span></span>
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
