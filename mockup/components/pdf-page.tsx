"use client";

import { useEffect, useRef, useState } from "react";
import type { RenderTask } from "pdfjs-dist";
import { pdfOf } from "./files.ts";

/** One page of an uploaded PDF, drawn as a picture. Links, forms and scripts in the file stay inactive. */
export function PdfPage({ id, n, width, near, of = "report" }: { id: string; n: number; width: number; near: boolean; of?: string }): React.JSX.Element {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<"wait" | "done" | "error">("wait");
  useEffect(() => {
    if (!near) { setState("wait"); return; }
    let task: RenderTask | undefined, stopped = false;
    void (async () => {
      try {
        const page = await (await pdfOf(id)).getPage(n);
        const el = canvas.current;
        if (stopped || !el) return;
        const viewport = page.getViewport({ scale: (width * Math.min(2, window.devicePixelRatio || 1)) / page.getViewport({ scale: 1 }).width });
        el.width = Math.round(viewport.width);
        el.height = Math.round(viewport.height);
        task = page.render({ canvas: el, viewport });
        await task.promise;
        if (!stopped) setState("done");
      } catch { if (!stopped) setState("error"); }
    })();
    return () => { stopped = true; task?.cancel(); };
  }, [id, n, width, near]);
  return (
    <>
      {near && <canvas ref={canvas} role="img" aria-label={`Page ${n} of the ${of}`} style={{ display: "block", width: "100%", height: "100%" }} />}
      {state !== "done" && <p className="s" style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", color: "#575756", padding: 30, textAlign: "center" }}>{state === "error" ? "This page could not be shown. The file may no longer be in this browser tab: upload it again." : `Page ${n}`}</p>}
    </>
  );
}
