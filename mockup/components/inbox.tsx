"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FOOT, GROUP, SHORT, count, firmName, titleOf, type Report, type Severity } from "../data/canvas.ts";
import { noOf, shownReports, versionOf } from "../data/activity.ts";
import { searchText } from "../data/search.ts";
import { ApprovalQueue } from "./decision.tsx";
import { useSession } from "./session.tsx";
import { st } from "./st.ts";
import { Badge, Seg, SeverityBadge } from "./ui.tsx";

export type DemoState = "normal" | "loading" | "empty" | "error";
type Status = "all" | "ready" | "busy" | "red";
type Sort = "urgent" | "new" | "prop";

const MATCH: Record<Status, (r: Report) => boolean> = {
  all: () => true,
  ready: (r) => !r.busy,
  busy: (r) => !!r.busy,
  red: (r) => count(r, "red") > 0,
};
const valuerName = (r: Report): string => firmName(r.v);
const weight = (r: Report): number => count(r, "red") * 10 + count(r, "amber") + (r.busy ? -1 : 0);
const SORTS: Record<Sort, (a: Report, b: Report) => number> = {
  urgent: (a, b) => weight(b) - weight(a) || a.t - b.t,
  new: (a, b) => b.t - a.t,
  prop: (a, b) => a.prop.localeCompare(b.prop, "en"),
};
/** R1 and the user's own files are only shown after their upload in this tab. */
const isNew = (r: Report): boolean => r.id === "R1" || !!r.own;
const versionText = (r: Report): string => (versionOf(r.id) > 1 ? `Version ${versionOf(r.id)}` : "");

export function Inbox({ initial }: { initial: DemoState }): React.JSX.Element {
  const router = useRouter();
  const { role, activity } = useSession();
  const reports = shownReports(activity);
  const [demo, setDemo] = useState(initial);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<Status>("all");
  const [sev, setSev] = useState<"all" | "red" | "amber">("all");
  const [valuer, setValuer] = useState("");
  const [check, setCheck] = useState("");
  const [sort, setSort] = useState<Sort>("urgent");
  const [view, setView] = useState<"Cards" | "Table">("Cards");
  const added = reports.filter(isNew);

  const ok = demo === "normal";
  const base = demo === "empty" ? [] : reports;
  const needle = q.trim().toLowerCase();
  const list = base
    .filter((r) => MATCH[status](r) && (sev === "all" || count(r, sev) > 0) && (!valuer || r.v === valuer) && (!check || r.f.some((f) => f.rule.startsWith(check))) && (!needle || searchText(r).includes(needle)))
    // The report uploaded in this tab comes first, except in A to Z order.
    .sort((a, b) => (sort === "prop" ? 0 : Number(isNew(b)) - Number(isNew(a))) || SORTS[sort](a, b));
  const all = base.flatMap((r) => r.f);
  const redReports = base.filter(MATCH.red).length;
  const filtered = !!(q || valuer || check || status !== "all" || sev !== "all");
  const clear = (): void => { setQ(""); setStatus("all"); setSev("all"); setValuer(""); setCheck(""); };
  const go = (id: string, rule?: string): void => { router.push(`/reports/${id}/findings${rule ? `?finding=${rule}` : ""}`); };

  const tiles: [Status, string, string, string][] = [
    ["red", "With high findings", "ink", base.length ? `${all.filter((f) => f.sev === "red").length} high findings in total` : ""],
    ["ready", "Ready", "li", "checks finished"],
    ["busy", "Processing", "gy", "running checks"],
    ["all", "All reports", "", added.length ? `${added.length} uploaded just now` : "uploaded 1 Dec 2026"],
  ];
  const message =
    demo === "error" ? { t: "Reports could not be loaded", s: "The connection was lost. Your filters are kept.", b: "Try again", go: () => { setDemo("normal"); } }
    : demo === "empty" ? { t: "No reports yet", s: "Uploaded valuation reports appear here once the virus scan starts." }
    : ok && !list.length ? { t: "No reports match", s: "Try a different search, or clear the filters.", b: "Clear filters", go: clear }
    : null;

  return (
    <main className="main fade">
      <p className="sr" aria-live="polite">{ok ? `${list.length} reports shown` : ""}</p>
      <header className="ro" style={{ alignItems: "flex-end" }}>
        <div><h1 className="h1">Needs your review</h1><p className="mu" style={{ fontSize: 15, marginTop: 8 }}>{ok && `${redReports} of ${base.length} reports have high findings. Start with the most urgent.`}</p></div>
        <div className="ro end">
          <label className="sr" htmlFor="q">Search reports</label>
          <input id="q" type="search" className="fld" style={{ width: 230 }} placeholder="Search reports" value={q} onChange={(e) => { setQ(e.target.value); }} />
          {role !== "Auditor" && <button type="button" className="btn main1" onClick={() => { router.push("/upload"); }}>Upload reports</button>}
        </div>
      </header>
      {ok && role === "Head of Valuation" && <ApprovalQueue />}
      <div className="tiles" role="group" aria-label="Filter by status">
        {tiles.map(([k, title, look, sub]) => (
          <button key={k} type="button" className={`tile ${look}${status === k ? " on" : ""}`} aria-pressed={status === k} onClick={() => { setStatus(status === k ? "all" : k); }}>
            <span className="b">{title}</span><strong>{base.filter(MATCH[k]).length}</strong><span className="mu s">{sub}</span>
          </button>
        ))}
      </div>
      <div className="two" style={{ gridTemplateColumns: "minmax(0,1fr)" }}>
        <section className="pn" style={{ padding: 0, overflow: "hidden" }} aria-label="Reports">
          <div className="ro" style={{ padding: "14px 22px" }}>
            <Seg label="Severity" value={sev} options={[["all", "All"], ["red", "▲ High"], ["amber", "◆ Medium"]]} onPick={setSev} />
            <label className="sr" htmlFor="fv">Valuer</label>
            <select id="fv" className="fld" value={valuer} onChange={(e) => { setValuer(e.target.value); }}>
              <option value="">All valuers</option>
              {[...new Set(reports.flatMap((r) => (r.v ? [r.v] : [])))].sort().map((v) => <option key={v} value={v}>{firmName(v)}</option>)}
            </select>
            <label className="sr" htmlFor="fs">Sort</label>
            <select id="fs" className="fld" value={sort} onChange={(e) => { setSort(e.target.value as Sort); }}>
              <option value="urgent">Most urgent</option><option value="new">Newest first</option><option value="prop">Property A to Z</option>
            </select>
            <label className="sr" htmlFor="fc">Check</label>
            <select id="fc" className="fld" value={check} onChange={(e) => { setCheck(e.target.value); }}>
              <option value="">All checks</option>
              {Object.entries(GROUP).map(([k, name]) => <option key={k} value={k}>{name} ({base.filter((r) => r.f.some((f) => f.rule.startsWith(k))).length})</option>)}
            </select>
            {filtered && <button type="button" className="lnk" onClick={clear}>Clear filters</button>}
            <Seg end label="View" value={view} options={[["Cards", "List"], ["Table", "Table"]]} onPick={setView} />
          </div>
          {demo === "loading" && <div role="status" className="co" style={{ padding: "10px 22px 22px" }}><span className="mu">Loading reports…</span><div className="sk" /><div className="sk" /><div className="sk" /><div className="sk" /></div>}
          {message && <div className="co" style={{ padding: "36px 22px", alignItems: "flex-start", borderTop: "1px solid var(--ln)" }}><h2>{message.t}</h2><p className="mu">{message.s}</p>{message.b && <button type="button" className="btn" onClick={message.go}>{message.b}</button>}</div>}
          {ok && view === "Cards" && list.map((r) => <Row key={r.id} r={r} go={go} />)}
          {ok && view === "Table" && list.length > 0 && (
            <div style={{ overflowX: "auto" }}>
              <table className="tb" style={{ minWidth: 700 }}>
                <thead><tr><th scope="col">Report</th><th scope="col">Valuer</th><th scope="col">Approach / method</th><th scope="col">Status</th><th scope="col" className="n">High</th><th scope="col" className="n">Medium</th><th scope="col" className="n">Uploaded</th></tr></thead>
                <tbody>
                  {list.map((r) => (
                    <tr key={r.id} className={r.busy ? "" : "go"} onClick={() => { if (!r.busy) go(r.id); }}>
                      <th scope="row"><button type="button" className="b" style={{ minHeight: 34, fontWeight: 700 }} disabled={!!r.busy}>{noOf(r.id)} {titleOf(r)}{versionText(r) && `, ${versionText(r).toLowerCase()}`}</button>{r.own?.title && <><br /><span className="mu s">{r.prop}</span></>}</th>
                      <td>{valuerName(r) || "Not matched"}</td><td>{r.m}</td><td>{r.busy ? "Running checks" : "Ready"}</td>
                      <td className="n">{r.busy ? "—" : count(r, "red")}</td><td className="n">{r.busy ? "—" : count(r, "amber")}</td><td className="n">{isNew(r) ? "Just now" : `09:${r.t}`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="mu s" style={{ padding: "12px 22px", borderTop: "1px solid var(--ln)" }}>{ok && `${list.length} of ${base.length} reports.`} {added.length ? `${added.map((r) => noOf(r.id)).join(", ")} uploaded just now, the others` : "Uploaded"} 1 Dec 2026, Asia/Qatar (AST).</p>
        </section>
      </div>
      <footer className="mu s" style={{ marginTop: "auto" }}>{FOOT}</footer>
    </main>
  );
}

function Row({ r, go }: { r: Report; go: (id: string) => void }): React.JSX.Element {
  const flagged = r.f.filter((f) => f.sev !== "info");
  return (
    <article className="rw">
      <button type="button" disabled={!!r.busy} onClick={() => { go(r.id); }}>
        <span className="rid">{noOf(r.id)}</span>
        <span style={{ minWidth: 0 }}><strong style={st("display: block; font-size: 15px; line-height: 1.25; overflow-wrap: anywhere")}>{titleOf(r)}{isNew(r) && <Badge kind="ok" style="margin-left: 8px">Just now</Badge>}{versionText(r) && <Badge kind="info" style="margin-left: 8px">{versionText(r)}</Badge>}</strong><span className="mu s">{r.own?.title && <>{r.prop}<br /></>}{r.busy ? "Running checks" : `${valuerName(r) || "Valuer not found"}, ${(r.m.split(" / ")[0] ?? "").toLowerCase()} approach`}</span></span>
        <span style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {r.busy ? <Badge kind="info" icon="●">Processing</Badge>
            : flagged.length ? flagged.map((f) => <SeverityBadge key={f.rule} sev={f.sev} text={SHORT[r.id + f.rule] ?? (r.own && f.title)} />)
            : <Badge kind="ok" icon="✓">No high or medium findings</Badge>}
        </span>
      </button>
    </article>
  );
}
