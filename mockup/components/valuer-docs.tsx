"use client";

import { useEffect, useState } from "react";
import { DOCS_ASKED, docId, type AddedValuer, type ValuerDoc } from "../data/valuers.ts";
import { bytesOf, pdfOf } from "./files.ts";
import { PdfPage } from "./pdf-page.tsx";
import { useSession } from "./session.tsx";
import { firmName } from "../data/names.ts";

const WIDTH = 620;

/** T47: the documents of a valuer, each with a button that shows it. */
export function ValuerDocs({ v }: { v: AddedValuer }): React.JSX.Element {
  const { record } = useSession();
  const [open, setOpen] = useState<ValuerDoc>();
  if (!v.docs.length) return <p className="mu">No documents on file.</p>;
  return (
    <>
      {v.docs.map((d) => {
        const name = DOCS_ASKED.find((x) => x.kind === d.kind)?.name ?? "", on = open?.kind === d.kind;
        return (
          <div key={d.kind} className="kv" style={{ alignItems: "center" }}>
            <span style={{ minWidth: 0 }}><strong>{name}</strong><br /><span className="mu s" style={{ overflowWrap: "anywhere" }}>{d.file}</span></span>
            <button type="button" className="btn" style={{ flex: "none" }} aria-expanded={on} aria-label={`${on ? "Hide" : "View"} ${name}`} onClick={() => { if (!on) record("Access", "Viewed valuer document", `${firmName(v.firm)}, ${name.toLowerCase()}`); setOpen(on ? undefined : d); }}>{on ? "Hide" : "View"}</button>
          </div>
        );
      })}
      {open && <Preview key={open.kind} id={docId(v.user, open.kind)} type={open.type} />}
    </>
  );
}

function Preview({ id, type }: { id: string; type: ValuerDoc["type"] }): React.JSX.Element {
  const [pages, setPages] = useState<number[]>([]), [image, setImage] = useState(""), [lost, setLost] = useState(false);
  useEffect(() => {
    let url = "", stopped = false;
    void (async () => {
      try {
        if (type === "pdf") {
          const doc = await pdfOf(id), heights: number[] = [];
          for (let n = 1; n <= doc.numPages; n++) { const { width, height } = (await doc.getPage(n)).getViewport({ scale: 1 }); heights.push((WIDTH * height) / width); }
          if (!stopped) setPages(heights);
        } else {
          const bytes = await bytesOf(id);
          if (!stopped) setImage((url = URL.createObjectURL(new Blob([bytes.slice()], { type: `image/${type}` }))));
        }
      } catch { if (!stopped) setLost(true); }
    })();
    return () => { stopped = true; if (url) URL.revokeObjectURL(url); };
  }, [id, type]);
  if (lost) return <p className="ph" role="status" style={{ marginTop: 10 }}>This document could not be shown. It may no longer be in this browser tab.</p>;
  return (
    <div className="doc" style={{ marginTop: 10, maxHeight: 520, overflow: "auto", padding: 16, borderRadius: 16 }} role="region" aria-label="Document" tabIndex={0}>
      {image && <img src={image} alt="The uploaded document" style={{ display: "block", flex: "none", maxWidth: "100%", margin: "0 auto" }} />}
      {pages.map((height, i) => <div key={i} className="paper" style={{ position: "relative", flex: "none", width: WIDTH, height, margin: "0 auto 14px" }}><PdfPage id={id} n={i + 1} width={WIDTH} near of="document" /></div>)}
    </div>
  );
}
