"use client";

import { useEffect, useRef, useState } from "react";
import { precheck } from "./intake.ts";
import { Icon } from "./ui.tsx";

/** A button that opens a pop-up to choose or drop one PDF. The upload starts when the user confirms. */
export function UploadButton({ label, about, busy, onSend, style }: { label: string; /** What the file must be, shown in the pop-up. */ about: string; busy: boolean; onSend: (file: File) => void; style?: React.CSSProperties }): React.JSX.Element {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn main1" style={style} disabled={busy} aria-haspopup="dialog" onClick={() => { setOpen(true); }}><Icon d="M12 16V4M7 9l5-5 5 5M4 16v4h16v-4" size={17} />{busy ? "Processing" : label}</button>
      {open && <UploadDialog title={label} about={about} close={() => { setOpen(false); }} onSend={onSend} />}
    </>
  );
}

function UploadDialog({ title, about, close, onSend }: { title: string; about: string; close: () => void; onSend: (file: File) => void }): React.JSX.Element {
  const box = useRef<HTMLDialogElement>(null);
  const [file, setFile] = useState<File>(), [wrong, setWrong] = useState(""), [over, setOver] = useState(false);
  useEffect(() => { if (!box.current?.open) box.current?.showModal(); }, []);
  const choose = (list: FileList | null): void => {
    const next = list?.[0];
    setOver(false);
    if (!next) return;
    const why = list.length > 1 ? "Choose one file only." : precheck(next);
    setWrong(why);
    setFile(why ? undefined : next);
  };
  return (
    <dialog ref={box} className="dlg" aria-labelledby="up-title" onClose={close} onClick={(e) => { if (e.target === box.current) box.current.close(); }}>
      <form className="co" onSubmit={(e) => { e.preventDefault(); if (file) { onSend(file); box.current?.close(); } }}>
        <div className="ro" style={{ flexWrap: "nowrap", alignItems: "flex-start" }}><div><h2 id="up-title" style={{ fontSize: 17 }}>{title}</h2><p className="mu" style={{ marginTop: 4 }}>{about}</p></div><button type="button" className="btn sq end" style={{ flex: "none" }} aria-label="Close" onClick={() => { box.current?.close(); }}>✕</button></div>
        <label className={over ? "zone on" : "zone"} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => { setOver(false); }} onDrop={(e) => { e.preventDefault(); choose(e.dataTransfer.files); }}>
          <input className="sr" type="file" accept="application/pdf,.pdf" aria-label="Choose the PDF file" onChange={(e) => { choose(e.target.files); e.target.value = ""; }} />
          <Icon d={file ? "M6 3h8l4 4v14H6zM14 3v4h4M9 14l2 2 4-4" : "M12 16V4M7 9l5-5 5 5M4 16v4h16v-4"} size={30} width={1.6} />
          {file ? <><strong style={{ overflowWrap: "anywhere" }}>{file.name}</strong><span className="mu s">{Math.max(1, Math.round(file.size / 1024)).toLocaleString("en-US")} KB. Click to choose another file</span></> : <><strong>Drop the PDF here, or <u>choose a file</u></strong><span className="mu s">One PDF, up to 50 MB and 150 pages</span></>}
        </label>
        {wrong && <p role="alert" className="b" style={{ color: "var(--red)" }}>▲ {wrong}</p>}
        <p className="mu s">Use fictional files only. The file is read in this browser and not sent anywhere.</p>
        <div className="ro" style={{ justifyContent: "flex-end" }}><button type="button" className="btn" onClick={() => { box.current?.close(); }}>Cancel</button><button type="submit" className="btn main1" disabled={!file}>Upload</button></div>
      </form>
    </dialog>
  );
}
