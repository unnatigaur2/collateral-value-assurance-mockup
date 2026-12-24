"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useSession } from "../../../components/session.tsx";
import { st } from "../../../components/st.ts";
import { Badge, Foot } from "../../../components/ui.tsx";
import { STAGE_MS } from "../../../data/activity.ts";
import { STAGES } from "../../../data/canvas.ts";
import { docOf } from "../../../data/docs.ts";

const MAX_BYTES = 50 * 1024 * 1024;

interface Added { id: number; name: string; bad: boolean; text: string }

function checkFile(file: File): Omit<Added, "id"> {
  const pdf = /\.pdf$/i.test(file.name);
  const big = file.size > MAX_BYTES;
  const text = !pdf ? "Only PDF files are accepted." : big ? "The file is larger than 50 MB. Upload a smaller PDF." : "File accepted. This prototype does not send or read it.";
  return { name: file.name, bad: !pdf || big, text };
}

export default function Upload(): React.JSX.Element {
  const router = useRouter();
  const { activity: { startedAt, r1Ready }, uploadR1 } = useSession();
  const [clock, setClock] = useState(() => Date.now());
  const [over, setOver] = useState(false);
  const [files, setFiles] = useState<Added[]>([{ id: 0, name: "scan-copy.pdf", bad: true, text: "The file is larger than 50 MB. Upload a smaller PDF." }]);
  const done = r1Ready;
  // The last stage stays "Running" until the report is in the inbox.
  const stage = done ? STAGES.length : startedAt ? Math.max(0, Math.min(STAGES.length - 1, Math.floor((clock - startedAt) / STAGE_MS))) : -1;

  useEffect(() => {
    if (!startedAt || done) return;
    const timer = setInterval(() => { setClock(Date.now()); }, 200);
    return () => { clearInterval(timer); };
  }, [startedAt, done]);

  function add(list: FileList | null): void {
    const added = [...(list ?? [])].map(checkFile);
    setFiles((old) => {
      const next = Math.max(0, ...old.map((f) => f.id)) + 1;
      return [...added.map((f, i) => ({ ...f, id: next + i })), ...old];
    });
    setOver(false);
  }

  return (
    <main className="main fade">
      <p className="sr" aria-live="polite">{startedAt && `R1: ${done ? "Ready" : STAGES[stage]}`}</p>
      <header><button type="button" className="lnk" onClick={() => { router.push("/reports"); }}>Back to reports</button><h1 className="h1">Upload reports</h1></header>
      <label className={over ? "dk drop on" : "dk drop"} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => { setOver(false); }} onDrop={(e) => { e.preventDefault(); add(e.dataTransfer.files); }}>
        <svg aria-hidden="true" width="54" height="54" viewBox="0 0 24 24" fill="none" stroke="#DFB642" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 16V4M7 9l5-5 5 5M4 16v4h16v-4" /></svg>
        <strong style={st("font-size: 32px; letter-spacing: -.03em; line-height: 1.1")}>{over ? "Drop to add" : "Drop PDF reports here"}</strong>
        <span className="mu">PDF only, up to 50 MB and 150 pages each</span>
        <input className="sr" type="file" accept="application/pdf,.pdf" multiple aria-label="Choose PDF files" onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
        <span className="btn lime">Choose files</span>
      </label>
      <section className="pn" aria-label="R1 upload">
        <div className="ro" style={{ paddingBottom: startedAt ? 18 : 0 }}>
          <span className="rid">R1</span>
          <div><strong style={{ fontSize: 18 }}>R1-valuation-report.pdf</strong><p className="mu s">{docOf("R1").titles.length} pages, {Math.round(docOf("R1").size / 1024)} KB{startedAt ? "" : ". Sample report with planted issues"}</p></div>
          {startedAt ? <span className={`sev ${done ? "ok" : "info"} end`}>{done ? "Ready" : "Processing"}</span> : <button type="button" className="btn lime end" onClick={uploadR1}>Use sample report R1</button>}
          {done && <button type="button" className="btn lime" onClick={() => { router.push("/reports/R1/findings"); }}>Open R1</button>}
        </div>
        {startedAt && <ol className="hs">{STAGES.map((k, i) => <li key={k} className={i < stage ? "d" : i === stage ? "r" : ""}>{k}<br /><span className="s">{i < stage ? "✓ Done" : i === stage ? "Running" : "Waiting"}</span></li>)}</ol>}
      </section>
      {files.map((f) => (
        <section key={f.id} className="pn ro">
          <Badge kind={f.bad ? "red" : "ok"} icon={f.bad ? "▲" : "✓"}>{f.bad ? "Rejected" : "Accepted"}</Badge>
          <div style={{ minWidth: 0 }}><strong>{f.name}</strong><p className="mu">{f.text}</p></div>
          <button type="button" className="btn end" onClick={() => { setFiles(files.filter((x) => x.id !== f.id)); }}>Dismiss</button>
        </section>
      ))}
      <Foot />
    </main>
  );
}
