"use client";

import { useState } from "react";
import type { QuoteId, Report } from "../data/canvas.ts";
import { correctionsOf } from "../data/corrections.ts";
import type { Status } from "../data/assignments.ts";
import type { Decision } from "../data/decisions.ts";
import { StatusBadge } from "./assignment-status.tsx";
import { CorrectionList } from "./corrections.tsx";
import { OwnReport } from "./own-report.tsx";

type Tab = "details" | "status" | "document";

/** What the valuer sees of an assignment or a report, in three tabs: the details, the status with its reason, and the document with the findings. */
export function ValuerReport({ facts, status, overdue, reason, r, d, note }: { facts: [string, string][]; status: Status; overdue: boolean; reason: string; r?: Report; d: Decision; note?: string }): React.JSX.Element {
  const [tab, setTab] = useState<Tab>("details");
  const [pick, setPick] = useState<{ q: QuoteId }>(); // the quote to open the document at
  const list = r ? correctionsOf(r, d) : [];
  const tabs: [Tab, string][] = [["details", "Property details"], ["status", list.length ? `Status and findings (${list.length})` : "Status and reason"], ["document", "Document"]];
  const go = (next: Tab): void => { setPick(undefined); setTab(next); };
  return (
    <>
      <div className="tabs" role="tablist" aria-label="Report" style={{ marginTop: 0 }}>
        {tabs.map(([key, name]) => <button key={key} type="button" role="tab" id={`tab-${key}`} aria-selected={tab === key} aria-controls="tab-panel" className={tab === key ? "tab on" : "tab"} onClick={() => { go(key); }}>{name}</button>)}
      </div>
      <div id="tab-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="co" style={{ flex: "1 0 auto" }}>
        {tab === "details" && (
          <section className="pn" aria-label="Property details">
            <dl className="facts">{facts.map(([name, value]) => <div key={name}><dt className="mu s">{name}</dt><dd>{value}</dd></div>)}</dl>
            <div className="why">
              <StatusBadge status={status} overdue={overdue} /><p style={{ flex: "1 1 300px", minWidth: 0, overflowWrap: "anywhere" }}>{reason}</p>
              {list.length > 0 && <button type="button" className="btn" onClick={() => { go("status"); }}>See the {list.length === 1 ? "finding" : `${list.length} findings`}</button>}
            </div>
          </section>
        )}
        {tab === "status" && (
          <section className="pn" aria-label="Status and reason">
            <div className="ro"><h2>{status === "Returned" ? "Returned by the bank" : "Status"}</h2><StatusBadge status={status} overdue={overdue} /></div>
            <p style={{ marginTop: 8, overflowWrap: "anywhere" }}>{reason}</p>
            {note && <p className="mu s" style={{ marginTop: 6 }}>{note}</p>}
            {r && list.length > 0 && <div role="group" aria-label="What to correct"><h2 style={{ margin: "18px 0 0" }}>What to correct</h2><CorrectionList id={r.id} list={list} onQuote={(q) => { setPick({ q }); setTab("document"); }} /></div>}
          </section>
        )}
        {tab === "document" && (r ? <OwnReport key={r.id} r={r} list={list} pick={pick} /> : <section className="pn empty"><strong>No report sent yet</strong><p className="mu">After the upload, the pages of your report are shown here, with the values read from it.</p></section>)}
      </div>
    </>
  );
}
