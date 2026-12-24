"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { precheck, type Job, type Pick } from "../../../components/intake.ts";
import { useSession } from "../../../components/session.tsx";
import { st } from "../../../components/st.ts";
import { Badge, Foot } from "../../../components/ui.tsx";
import { MAX_TITLE, STAGE_MS, noOf, versionOf } from "../../../data/activity.ts";
import { STAGES } from "../../../data/canvas.ts";
import { docOf } from "../../../data/docs.ts";

const NOTE: Record<Job["state"], string> = { waiting: "Waiting", running: "Processing", ready: "Ready", refused: "Refused" };

export default function Upload(): React.JSX.Element {
  const router = useRouter();
  const { activity: { startedAt, r1Ready, r1Cleared }, uploadR1, jobs, uploadFiles, dismiss } = useSession();
  const [clock, setClock] = useState(() => Date.now());
  const [over, setOver] = useState(false);
  const [picks, setPicks] = useState<Pick[]>([]); // chosen, not uploaded yet
  const [example, setExample] = useState(true);
  const done = r1Ready;
  // The last stage stays "Running" until the report is in the inbox.
  const stage = done ? STAGES.length : startedAt ? Math.max(0, Math.min(STAGES.length - 1, Math.floor((clock - startedAt) / STAGE_MS))) : -1;

  useEffect(() => {
    if (!startedAt || done) return;
    const timer = setInterval(() => { setClock(Date.now()); }, 200);
    return () => { clearInterval(timer); };
  }, [startedAt, done]);

  function add(list: FileList | null): void {
    const chosen = [...(list ?? [])].map((file) => ({ file, title: "" }));
    // A file that cannot be used is refused at once, before the user types a title.
    const refused = chosen.filter((p) => precheck(p.file));
    if (refused.length) uploadFiles(refused);
    setPicks((old) => [...old, ...chosen.filter((p) => !refused.includes(p))]);
    setOver(false);
  }

  return (
    <main className="main fade">
      <p className="sr" aria-live="polite">{picks.length > 0 && `${picks.length} chosen, not uploaded yet. `}{startedAt && `R1: ${done ? "Ready" : STAGES[stage]}. `}{jobs.map((j) => `${j.file}: ${j.state === "running" ? STAGES[j.stage] : NOTE[j.state]}. `)}</p>
      <header><button type="button" className="lnk" onClick={() => { router.push("/reports"); }}>Back to reports</button><h1 className="h1">Upload reports</h1></header>
      <label className={over ? "dk drop on" : "dk drop"} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => { setOver(false); }} onDrop={(e) => { e.preventDefault(); add(e.dataTransfer.files); }}>
        <svg aria-hidden="true" width="54" height="54" viewBox="0 0 24 24" fill="none" stroke="#DFB642" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 16V4M7 9l5-5 5 5M4 16v4h16v-4" /></svg>
        <strong style={st("font-size: 32px; letter-spacing: -.03em; line-height: 1.1")}>{over ? "Drop to add" : "Drop PDF reports here"}</strong>
        <span className="mu">PDF only, up to 50 MB and 150 pages each. Use fictional files only. They are read in this browser and not sent anywhere.</span>
        <input className="sr" type="file" accept="application/pdf,.pdf" multiple aria-label="Choose PDF files" onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
        <span className="btn lime">Choose files</span>
      </label>
      {picks.length > 0 && (
        <form className="pn co" aria-label="Chosen files" onSubmit={(e) => { e.preventDefault(); uploadFiles(picks); setPicks([]); }}>
          {picks.map((p, i) => (
            <div key={i} className="ro" style={{ alignItems: "flex-end", gap: 14 }}>
              <div style={{ flex: "1 1 220px", minWidth: 0 }}><strong style={{ fontSize: 18, overflowWrap: "anywhere" }}>{p.file.name}</strong><p className="mu s">{Math.max(1, Math.round(p.file.size / 1024)).toLocaleString("en-US")} KB. Not uploaded yet</p></div>
              <label className="co" style={{ flex: "2 1 320px", gap: 5 }}><span className="b s">Report title (optional)</span>
                <input className="fld" style={{ width: "100%" }} maxLength={MAX_TITLE} placeholder="Empty: property type and district from the PDF" value={p.title} onChange={(e) => { const title = e.target.value; setPicks((old) => old.map((o) => (o === p ? { ...o, title } : o))); }} />
              </label>
              <button type="button" className="btn" aria-label={`Remove ${p.file.name}`} onClick={() => { setPicks((old) => old.filter((o) => o !== p)); }}>Remove</button>
            </div>
          ))}
          <button type="submit" className="btn main1" style={{ alignSelf: "flex-end" }}>{picks.length > 1 ? `Upload ${picks.length} reports` : "Upload"}</button>
        </form>
      )}
      {jobs.map((job) => <JobPanel key={job.key} job={job} open={() => { router.push(`/reports/${job.id}/findings`); }} dismiss={() => { dismiss(job.key); }} />)}
      {!r1Cleared && <section className="pn" aria-label="R1 upload">
        <div className="ro" style={{ paddingBottom: startedAt ? 18 : 0 }}>
          <span className="rid">R1</span>
          <div><strong style={{ fontSize: 18 }}>R1-valuation-report.pdf</strong><p className="mu s">{docOf("R1").titles.length} pages, {Math.round(docOf("R1").size / 1024)} KB{startedAt ? "" : ". Sample report with planted issues"}</p></div>
          {startedAt ? <span className={`sev ${done ? "ok" : "info"} end`}>{done ? "Ready" : "Processing"}</span> : <button type="button" className="btn lime end" onClick={uploadR1}>Use sample report R1</button>}
          {done && <button type="button" className="btn lime" onClick={() => { router.push("/reports/R1/findings"); }}>Open R1</button>}
        </div>
        {startedAt && <ol className="hs">{STAGES.map((k, i) => <li key={k} className={i < stage ? "d" : i === stage ? "r" : ""}>{k}<br /><span className="s">{i < stage ? "✓ Done" : i === stage ? "Running" : "Waiting"}</span></li>)}</ol>}
      </section>}
      {example && (
        <section className="pn ro">
          <Badge kind="red" icon="▲">Rejected</Badge>
          <div style={{ minWidth: 0 }}><strong>scan-copy.pdf</strong><p className="mu">Example: the file is larger than 50 MB. Upload a smaller PDF.</p></div>
          <button type="button" className="btn end" onClick={() => { setExample(false); }}>Dismiss</button>
        </section>
      )}
      <Foot />
    </main>
  );
}

/** One of the user's own files on its way through the stages. */
function JobPanel({ job, open, dismiss }: { job: Job; open: () => void; dismiss: () => void }): React.JSX.Element {
  const { state, stage, notes } = job;
  if (state === "refused") {
    return (
      <section className="pn ro" role="alert">
        <Badge kind="red" icon="▲">Refused</Badge>
        <div style={{ flex: "1 1 300px", minWidth: 0 }}><strong style={{ overflowWrap: "anywhere" }}>{job.file}</strong><p className="mu">{job.of && `${job.of} stays as it is. `}{job.text}</p></div>
        <button type="button" className="btn end" onClick={dismiss}>Dismiss</button>
      </section>
    );
  }
  const at = state === "ready" ? STAGES.length : stage;
  return (
    <section className="pn" aria-label={`Upload of ${job.file}`}>
      <div className="ro" style={{ paddingBottom: 18 }}>
        {job.id && <span className="rid">{noOf(job.id)}</span>}
        <div style={{ minWidth: 0 }}><strong style={{ fontSize: 18, overflowWrap: "anywhere" }}>{job.file}</strong><p className="mu s">{job.title && `Title: ${job.title}. `}{job.of ? `New version of ${job.of}${job.id ? `: version ${versionOf(job.id)}` : ""}. ` : ""}Your own file, read in this browser</p></div>
        <span className={`sev ${state === "ready" ? "ok" : "info"} end`}>{NOTE[state]}</span>
        {state === "ready" && <button type="button" className="btn lime" onClick={open}>Open {noOf(job.id ?? "")}</button>}
      </div>
      <ol className="hs">{STAGES.map((k, i) => <li key={k} className={i < at ? "d" : i === at ? "r" : ""}>{k}<br /><span className="s">{notes[k] ?? (i < at ? "✓ Done" : i === at ? "Running" : "Waiting")}</span></li>)}</ol>
    </section>
  );
}
