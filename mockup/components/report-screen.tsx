"use client";

import { useRouter } from "next/navigation";
import { equation, money } from "../data/calc.ts";
import type { Report } from "../data/canvas.ts";
import { Benchmark } from "./benchmark.tsx";
import { DocWorkspace } from "./doc-workspace.tsx";
import { Governance } from "./governance.tsx";
import { Recalculation } from "./recalculation.tsx";
import { st } from "./st.ts";
import { TABS, type TabSlug } from "./tabs.ts";
import { Foot, Icon } from "./ui.tsx";
import { Variance } from "./variance.tsx";

const FIGURE = "font-size: 27px; line-height: 1.15; font-weight: 700; letter-spacing: -.03em";

export function ReportScreen({ r, tab, finding, state }: { r: Report; tab: TabSlug; finding?: string; state: "normal" | "loading" | "error" }): React.JSX.Element {
  const router = useRouter();
  const recalculated = equation(r.id)?.recalculated;
  return (
    <main className="main fade" style={{ gap: 14, paddingTop: 20 }}>
      <header className="dk ban">
        <button type="button" className="btn gh sq" aria-label="Back to reports" title="Back to reports" onClick={() => { router.push("/reports"); }}><Icon d="M19 12H5M11 6l-6 6 6 6" size={20} width={2.2} /></button>
        <div style={{ flex: "1 1 340px", minWidth: 0 }}>
          <h1 style={st("font-size: 34px; line-height: 1.05; letter-spacing: -.035em; font-weight: 700")}>{r.prop}</h1>
          <p className="mu" style={{ marginTop: 4 }}>{r.id}, Valuer {r.v}, {r.m}, valuation date {r.date}</p>
        </div>
        <div><p className="mu s">Value stated in report</p><p style={st(FIGURE)}>{r.value}</p></div>
        {recalculated && <div style={st("padding-left: 20px; border-left: 1px solid #33578F")}><p className="mu s">Recalculated</p><p style={st(`${FIGURE}; color: #DFB642`)}>QAR {money(recalculated)}</p></div>}
      </header>
      <nav className="tabs" aria-label="Report">
        {TABS.map((t) => <button key={t.slug} type="button" className={t.slug === tab ? "tab on" : "tab"} aria-current={t.slug === tab ? "page" : undefined} onClick={() => { router.push(`/reports/${r.id}/${t.slug}`); }}>{t.name}</button>)}
      </nav>
      {(tab === "findings" || tab === "extracted") && <DocWorkspace r={r} tab={tab} finding={finding} state={state} />}
      {tab === "recalculation" && <Recalculation r={r} />}
      {tab === "benchmark" && <Benchmark r={r} />}
      {tab === "variance" && <Variance r={r} />}
      {tab === "governance" && <Governance r={r} />}
      <Foot />
    </main>
  );
}
