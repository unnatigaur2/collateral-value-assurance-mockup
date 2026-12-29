"use client";

import { noOf, versionOf } from "../data/activity.ts";
import { STAGES } from "../data/canvas.ts";
import type { Job } from "./intake.ts";
import { Badge } from "./ui.tsx";

export const NOTE: Record<Job["state"], string> = { waiting: "Waiting", running: "Processing", ready: "Ready", refused: "Refused" };

/** One of the user's own files on its way through the stages. */
export function JobPanel({ job, open, dismiss }: { job: Job; open?: () => void; dismiss: () => void }): React.JSX.Element {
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
        {state === "ready" && open && <button type="button" className="btn lime" onClick={open}>Open {noOf(job.id ?? "")}</button>}
      </div>
      <ol className="hs">{STAGES.map((k, i) => <li key={k} className={i < at ? "d" : i === at ? "r" : ""}>{k}<br /><span className="s">{notes[k] ?? (i < at ? "✓ Done" : i === at ? "Running" : "Waiting")}</span></li>)}</ol>
    </section>
  );
}
