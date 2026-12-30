"use client";

import { useRouter } from "next/navigation";
import { equation, money } from "../data/calc.ts";
import { noOf, reportIn, versionOf, versionsOf } from "../data/activity.ts";
import { firmName, titleOf, type Report } from "../data/canvas.ts";
import { decisionOf } from "../data/decisions.ts";
import { milestonesOf } from "../data/milestones.ts";
import { Benchmark } from "./benchmark.tsx";
import { LoanTab } from "./borrower.tsx";
import { DocWorkspace } from "./doc-workspace.tsx";
import { Governance } from "./governance.tsx";
import { DecisionTab } from "./decision.tsx";
import { Memo } from "./memo.tsx";
import { Milestones } from "./milestones.tsx";
import { useSession } from "./session.tsx";
import { useState } from "react";
import { Recalculation } from "./recalculation.tsx";
import { st } from "./st.ts";
import { TABS, type TabSlug } from "./tabs.ts";
import { download, useToast } from "./toast.tsx";
import { Badge, Foot, Icon, Message } from "./ui.tsx";
import { Variance } from "./variance.tsx";

const FIGURE = "font-size: 21px; line-height: 1.15; font-weight: 700; letter-spacing: -.03em";

interface Props { tab: TabSlug; finding?: string; state: "normal" | "loading" | "error" }

export function ReportScreen({ id, ...props }: Props & { id: string }): React.JSX.Element | null {
  const { activity } = useSession();
  const r = reportIn(activity, id);
  return r ? <Screen r={r} {...props} /> : null;
}

function Screen({ r, tab, finding, state }: Props & { r: Report }): React.JSX.Element {
  const router = useRouter();
  const { activity, role, recordReport, uploadFiles } = useSession();
  const [busy, setBusy] = useState(false);
  const [toast, say] = useToast();
  const no = noOf(r.id), version = versionOf(r.id), versions = versionsOf(activity, no), latest = versions.at(-1);
  const old = !!r.own && r.id !== latest;
  const gate = r.own?.gates[tab];
  const recalculated = r.own?.gates["recalculation"] ? undefined : equation(r.id)?.recalculated;
  const save = async (): Promise<void> => {
    setBusy(true);
    try {
      const { findingsPdf } = await import("../data/findings-pdf.ts");
      download(`${no}${versions.length > 1 ? `-version-${version}` : ""}-findings-report.pdf`, "application/pdf", (await findingsPdf(r, versions.length)) as Uint8Array<ArrayBuffer>);
      recordReport("Downloaded findings report", r.id);
      say("Findings report downloaded");
    } catch { say("The findings report could not be made. Try again."); }
    setBusy(false);
  };
  return (
    <main className="main fade" style={{ gap: 14, paddingTop: 20 }}>
      <header className="dk ban noprint">
        <button type="button" className="btn gh sq" aria-label="Back to reports" title="Back to reports" onClick={() => { router.push("/reports"); }}><Icon d="M19 12H5M11 6l-6 6 6 6" size={20} width={2.2} /></button>
        <div style={{ flex: "1 1 340px", minWidth: 0 }}>
          <h1 style={st("font-size: 24px; line-height: 1.05; letter-spacing: -.035em; font-weight: 700; overflow-wrap: anywhere")}>{titleOf(r)}</h1>
          <p className="mu" style={{ marginTop: 4 }}>{no}{versions.length > 1 && `, version ${version}`}, {r.own?.title && `${r.prop}, `}{firmName(r.v) || "valuer not found"}, {r.m}, valuation date {r.date}{r.own && !r.own.match && !r.own.loan && ". No matching property found"}</p>
        </div>
        <div><p className="mu s">Value stated in report</p><p style={st(FIGURE)}>{r.value}</p></div>
        {recalculated && <div style={st("padding-left: 20px; border-left: 1px solid #33578F")}><p className="mu s">Recalculated</p><p style={st(`${FIGURE}; color: #DFB642`)}>QAR {money(recalculated)}</p></div>}
      </header>
      <Milestones steps={milestonesOf(r, decisionOf(activity, r.id), old)} />
      {old && (
        <div className="pn ro" role="note">
          <strong>Version {version} of {versions.length}, replaced by a newer version</strong>
          <button type="button" className="btn end" onClick={() => { router.push(`/reports/${latest}/${tab}`); }}>Open the latest version</button>
        </div>
      )}
      <div className="ro noprint" style={{ gap: 12 }}>
      <nav className="tabs" aria-label="Report" style={{ flex: "1 1 auto", gap: 0 }}>
        {TABS.map((t) => <button key={t.slug} type="button" className={t.slug === tab ? "tab on" : "tab"} aria-current={t.slug === tab ? "page" : undefined} onClick={() => { router.push(`/reports/${r.id}/${t.slug}`); }}>{t.name}</button>)}
      </nav>
      {versions.length > 1 && (
        <select className="fld" aria-label="Version" value={r.id} onChange={(e) => { router.push(`/reports/${e.target.value}/${tab}`); }}>
          {versions.toReversed().map((id) => <option key={id} value={id}>Version {versionOf(id)}{id === latest ? ", latest" : ""}</option>)}
        </select>
      )}
      {r.own && !old && role !== "Auditor" && (
        <label className="btn pick">Upload new version
          <input className="sr" type="file" accept="application/pdf,.pdf" onChange={(e) => { const files = [...(e.target.files ?? [])]; if (files.length) { uploadFiles(files.map((file) => ({ file, title: "" })), no); router.push("/upload"); } }} />
        </label>
      )}
      <button type="button" className="btn lime" disabled={busy} onClick={() => { void save(); }}>{busy ? "Preparing…" : "Download findings report"}</button>
      </div>
      {(tab === "findings" || tab === "extracted") && <DocWorkspace r={r} tab={tab} finding={finding} state={state} />}
      {gate && <Message badge={<Badge kind="no" icon="–">Not checked</Badge>} {...gate} />}
      {!gate && tab === "recalculation" && <Recalculation r={r} />}
      {!gate && tab === "benchmark" && <Benchmark r={r} />}
      {!gate && tab === "variance" && <Variance r={r} />}
      {!gate && tab === "governance" && <Governance r={r} />}
      {tab === "loan" && <LoanTab r={r} />}
      {tab === "decision" && <DecisionTab r={r} old={old} />}
      {tab === "memo" && <Memo r={r} />}
      <Foot />
      {toast}
    </main>
  );
}
