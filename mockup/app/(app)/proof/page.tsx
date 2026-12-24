"use client";

import { useEffect, useState } from "react";
import { Badge, Foot } from "../../../components/ui.tsx";
import { PIPELINE, TESTS, restoreResults, siteOf, timeText, type Outcome, type Result, type Results, type TestId } from "../../../data/proof.ts";

const KEY = "cva-proof";
const LOOK: Record<Outcome, [kind: string, icon: string, text: string]> = {
  blocked: ["ok", "✓", "Blocked"], "not-blocked": ["red", "▲", "Not blocked"], unclear: ["amber", "◆", "Not proven"], offline: ["no", "–", "No answer"],
};
const WHY: Record<Exclude<Outcome, "blocked">, string> = {
  "not-blocked": "The attempt was not refused. This needs a fix.", unclear: "The expected refusal did not appear, so this does not count as blocked.", offline: "No connection, so nothing was tested.",
};

export default function Proof(): React.JSX.Element {
  const [results, setResults] = useState<Results>({});
  const [running, setRunning] = useState<TestId | null>(null);
  const [link, setLink] = useState<"checking" | "yes" | "no">("checking");
  const [site, setSite] = useState("");
  const [siteError, setSiteError] = useState(false);
  useEffect(() => {
    setResults(restoreResults(sessionStorage.getItem(KEY)));
    fetch("/api/proof").then((r) => r.json()).then((d: { connected: boolean }) => { setLink(d.connected ? "yes" : "no"); }).catch(() => { setLink("no"); });
  }, []);

  function save(next: Results): void { setResults(next); sessionStorage.setItem(KEY, JSON.stringify(next)); }
  async function run(id: TestId): Promise<void> {
    if (id === "send" && !siteOf(site)) { setSiteError(true); return; }
    setRunning(id);
    let result: Result = { outcome: "offline", answer: "The test could not be started.", at: Date.now() };
    try {
      const answer = await fetch("/api/proof", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, site }) });
      if (answer.ok) result = (await answer.json()) as Result;
    } catch { /* stays "No answer" */ }
    save({ ...results, [id]: result });
    if (id !== "checks") setLink(result.outcome === "offline" ? "no" : "yes");
    setRunning(null);
  }

  const done = Object.values(results);
  return (
    <main className="main fade">
      <header className="ro" style={{ alignItems: "flex-end" }}>
        <div style={{ flex: "1 1 0", minWidth: 0 }}>
          <h1 className="h1">Compliance check</h1>
          <p className="mu" style={{ fontSize: 17, marginTop: 8 }}>Real security tests on the real CVA application, and the rule each one supports.</p>
        </div>
        <div className="ro end noprint">
          <Badge kind={link === "yes" ? "ok" : link === "no" ? "red" : "no"} icon={link === "yes" ? "✓" : link === "no" ? "▲" : "–"}>{link === "yes" ? "Connected to the real application" : link === "no" ? "Real application not connected" : "Connecting"}</Badge>
          <button type="button" className="btn" disabled={!done.length || !!running} onClick={() => { save({}); }}>Clear</button>
          <button type="button" className="btn main1" onClick={() => { print(); }}>Print record</button>
        </div>
      </header>
      <section className="pn" style={{ padding: "8px 8px" }}>
        <table className="tb">
          <thead><tr><th scope="col">We try to</th><th scope="col">Rule it supports</th><th scope="col">What the real system did</th></tr></thead>
          <tbody>
            {TESTS.map((t, i) => {
              const r = results[t.id], busy = running === t.id;
              const [kind, icon, text] = r ? LOOK[r.outcome] : LOOK.offline;
              return (
                <tr key={t.id}>
                  <th scope="row" style={{ width: "33%" }}><strong style={{ fontSize: 17 }}>{i + 1}. {t.title}</strong><br /><span className="mu s" style={{ fontWeight: 500 }}>{t.like}</span></th>
                  <td style={{ width: "25%" }}>{t.asks}<br /><span className="mu s">QCB {t.rule}, ISO 27001 {t.iso}</span></td>
                  <td aria-live="polite">
                    <div className="ro" style={{ flexWrap: "nowrap", gap: 14 }}>
                      <div style={{ flex: "1 1 0", minWidth: 0 }}>
                        {busy ? <span className="mu">Trying…</span> : r ? (
                          <>
                            <div className="ro" style={{ gap: 8 }}><Badge kind={kind} icon={icon} style="font-size: 16px; padding: 5px 13px">{t.id === "checks" ? (r.outcome === "blocked" ? "Passed" : r.outcome === "not-blocked" ? "Not passed" : text) : text}</Badge>{r.site && <strong>{r.site}</strong>}<span className="mu s">{timeText(r.at)}</span></div>
                            <p style={{ marginTop: 5 }}>{r.outcome === "blocked" ? t.blocked : t.id === "checks" && r.outcome === "not-blocked" ? "At least one inspection failed." : WHY[r.outcome as keyof typeof WHY]}</p>
                            {r.list && <p className="s" style={{ marginTop: 3 }}>{r.list.map((l) => `${l.ok ? "✓" : "▲"} ${l.name}`).join("  ·  ")}</p>}
                            {r.outcome !== "offline" && <details className="mu s noprint" style={{ marginTop: 3, overflowWrap: "anywhere" }}><summary style={{ cursor: "pointer" }}>The system’s own words</summary>{r.answer}</details>}
                          </>
                        ) : t.id === "send" ? (
                          <label className="s mu">Website the client names<input className="fld" style={{ display: "block", width: "100%", marginTop: 4, fontSize: 16, borderColor: siteError ? "var(--red)" : undefined }} placeholder="for example google.com" autoComplete="off" value={site} onChange={(e) => { setSite(e.target.value); setSiteError(false); }} onKeyDown={(e) => { if (e.key === "Enter") void run("send"); }} />{siteError && <span role="alert" style={{ color: "var(--red)" }}>Enter a website, for example google.com</span>}</label>
                        ) : <span className="mu">Not tried yet</span>}
                      </div>
                      {r && t.id === "send" && !busy ? <button type="button" className="btn noprint" disabled={!!running} onClick={() => { const { send: _, ...rest } = results; save(rest); setSite(""); }}>Another site</button>
                        : <button type="button" className={`btn noprint${r ? "" : " main1"}`} disabled={!!running} aria-label={`Run test ${i + 1}: ${t.title}`} onClick={() => { void run(t.id); }}>{r ? "Run again" : "Run test"}</button>}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
      <section className="pn" style={{ padding: "14px 22px" }} aria-label="Compliance in the pipeline">
        <div className="ro"><h2>Compliance in the pipeline</h2><span className="mu s end">Planned for the future. Not met yet.</span></div>
        <div className="s" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(420px, 1fr))", columnGap: 36, marginTop: 6 }}>
          {PIPELINE.map((c) => <div key={c.name} className="kv" style={{ alignItems: "center", padding: "5px 0" }}><span title={c.about}>{c.name}</span><Badge kind="info" style="font-size: 13px; padding: 1px 8px">In pipeline</Badge></div>)}
        </div>
      </section>
      <Foot />
    </main>
  );
}
