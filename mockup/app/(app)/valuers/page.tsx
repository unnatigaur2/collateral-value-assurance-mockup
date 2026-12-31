"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Firm, PanelBadge } from "../../../components/firm.tsx";
import { useSession } from "../../../components/session.tsx";
import { download, useToast } from "../../../components/toast.tsx";
import { Seg } from "../../../components/ui.tsx";
import { shownFirms } from "../../../data/activity.ts";
import { concentration } from "../../../data/borrowers.ts";
import { loansNow } from "../../../data/loans.ts";
import { COLUMNS, intervalOf, isFlagged, num, scorecardCsv } from "../../../data/firms.ts";
import { firmName } from "../../../data/names.ts";

const x = (n: number): number => ((n + 2) / 16) * 100;
const SORTS: [number, string][] = [[3, "By deviation"], [1, "By volume"], [7, "By high per upload"], [9, "By median days"]];

export default function Scorecard(): React.JSX.Element {
  const router = useRouter();
  const { wide, activity, record, role } = useSession();
  const firms = shownFirms(activity);
  const [toast, say] = useToast();
  const [view, setView] = useState<"Chart" | "Table">("Table");
  const [sort, setSort] = useState(3);
  const [firm, setFirm] = useState("V03");
  const at = (f: string[], i: number): number => num(f[i] ?? "");
  const rows = [...firms].sort((a, b) => at(b, sort) - at(a, sort) || at(b, 3) - at(a, 3));
  useEffect(() => { record("Access", "Viewed scorecard", "Valuer scorecard"); }, [record]);
  const chart = view === "Chart";
  return (
    <main className="main fade">
      <header className="ro" style={{ alignItems: "flex-end" }}>
        <div><h1 className="h1">Valuer scorecard</h1><p className="mu" style={{ fontSize: 14, marginTop: 8 }}>{firms.length} firms, {firms.filter(isFlagged).length} flagged for review. Select a firm to see why.</p></div>
        <div className="ro end">
          <Seg label="View" value={view} options={[["Table", "Table"], ["Chart", "Chart"]]} onPick={setView} />
          {role === "Head of Valuation" && <button type="button" className="btn lime" onClick={() => { router.push("/valuers/add"); }}>Add valuer</button>}
          <button type="button" className="btn main1" onClick={() => { download("valuer-scorecard.csv", "text/csv", scorecardCsv(firms)); record("Access", "Exported scorecard CSV", "Valuer scorecard"); say("Scorecard CSV exported. The export is in the audit log."); }}>Export CSV</button>
        </div>
      </header>
      <div className="ro" style={{ gap: 8 }}>{["panel register", "MoJ bulletin", "collateral system"].map((f) => <span key={f} className="feed">Simulated feed — {f} format</span>)}</div>
      {!chart && (
        <section className="pn" style={{ flex: "none", padding: "8px 6px", overflowX: "auto" }}>
          <table className="tb s" style={{ minWidth: 1080 }}>
            <thead><tr>{COLUMNS.map((c, i) => <th key={c} scope="col" className={i && i < 12 ? "n" : ""} style={{ whiteSpace: "normal" }}>{c}</th>)}</tr></thead>
            <tbody>
              {rows.map(([code = "", ...cells]) => {
                const go = (): void => { setFirm(code); setView("Chart"); };
                return <tr key={code} className={firm === code ? "go on" : "go"} onClick={go}><th scope="row"><button type="button" className="b" style={{ minHeight: 26, fontWeight: 700, whiteSpace: "nowrap" }}>{firmName(code)}</button></th>{cells.map((c, i) => <td key={i} className="n">{i === 1 ? `${c}%` : c}</td>)}<td><PanelBadge code={code} /></td></tr>;
              })}
            </tbody>
          </table>
        </section>
      )}
      {chart && (
        <div className="two" style={{ gridTemplateColumns: wide ? "minmax(0,1fr) 430px" : "minmax(0,1fr)" }}>
          <div className="co">
            <section className="pn" style={{ padding: "18px 12px" }} aria-label="Firms by deviation from the peer median">
              <div className="ro" style={{ padding: "0 12px 6px" }}><h2>Mean deviation from the peer median</h2><label className="sr" htmlFor="ss">Sort firms</label><select id="ss" className="fld end" value={sort} onChange={(e) => { setSort(Number(e.target.value)); }}>{SORTS.map(([i, t]) => <option key={i} value={i}>{t}</option>)}</select></div>
              <div style={{ display: "grid", gridTemplateColumns: "150px minmax(0,1fr) 62px", gap: 12, padding: "0 12px" }}><span /><div className="plot" style={{ height: 24 }}><span className="lab mu" style={{ left: `${x(0)}%` }}>0%</span><span className="lab mu" style={{ left: `${x(5)}%` }}>+5% flag line</span><span className="lab mu" style={{ left: `${x(10)}%` }}>+10%</span></div></div>
              {rows.map((f) => {
                const code = f[0] ?? "", [low, high] = intervalOf(f), flag = isFlagged(f);
                return (
                  <button key={code} type="button" className={`fm${firm === code ? " on" : ""}${flag ? " fg" : ""}`} aria-pressed={firm === code} aria-label={`${firmName(code)}, mean deviation ${f[3]}, 90% interval ${f[4]}${flag ? ", flagged for review" : ""}`} onClick={() => { setFirm(code); }}>
                    <span className="b">{firmName(code)}</span>
                    <span className="trk"><span style={{ position: "absolute", left: `${x(0)}%`, top: -10, bottom: -10, width: 1, background: "var(--ctl)" }} /><span style={{ position: "absolute", left: `${x(5)}%`, top: -10, bottom: -10, borderLeft: "1px dashed var(--ctl)" }} /><span className="iv" style={{ left: `${x(low)}%`, width: `${x(high) - x(low)}%` }} /><span className="mn" style={{ left: `${x(num(f[3] ?? ""))}%` }} /></span>
                    <strong style={{ textAlign: "right" }}>{f[3]}</strong>
                  </button>
                );
              })}
              <p className="mu s" style={{ padding: "10px 12px 0" }}>● mean, bar is the 90% interval. Flagged when there are 20 or more valuations and the interval starts above +5%.</p>
            </section>
            <Groups />
          </div>
          <Firm code={firm} full={false} />
        </div>
      )}
      {!chart && <Groups />}
      {toast}
    </main>
  );
}

function Groups(): React.JSX.Element {
  const { activity } = useSession();
  return (
    <section className="pn" aria-label="Borrower-group concentration">
      <div className="ro"><h2>Borrower groups that rely on one firm</h2><span className="mu end">GV-02. Limit 80%, placeholder — to be set by bank policy</span></div>
      {concentration(loansNow(activity.decisions)).map(([id, text, share]) => <div key={id} style={{ display: "grid", gridTemplateColumns: "170px minmax(0,1fr) 54px", gap: 16, alignItems: "center", paddingTop: 18 }}><span><strong>{id}</strong><br /><span className="mu s">{text}</span></span><div className="mt o" role="img" aria-label={`${share} percent of value; the limit is 80 percent`}><i style={{ width: `${share}%` }} /><u style={{ left: "80%" }} /></div><strong style={{ fontSize: 15 }}>{share}%</strong></div>)}
    </section>
  );
}
