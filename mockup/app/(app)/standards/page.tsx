"use client";

import { useState } from "react";
import { st } from "../../../components/st.ts";
import { Badge, Foot } from "../../../components/ui.tsx";
import { CHECKED, CONTROLS, NEXT, type Control } from "../../../data/standards.ts";

const Status = ({ c }: { c: Control }): React.JSX.Element => (c.status === "tested" ? <Badge kind="ok" icon="✓">Built and tested</Badge> : <Badge kind="amber" icon="◆">Partly built</Badge>);

export default function Standards(): React.JSX.Element {
  const [name, setName] = useState(CONTROLS[0]!.name);
  const on = CONTROLS.find((c) => c.name === name) ?? CONTROLS[0]!;
  const tested = CONTROLS.filter((c) => c.status === "tested").length;
  return (
    <main className="main fade">
      <header>
        <h1 className="h1">Security and standards</h1>
        <p className="mu" style={{ fontSize: 17, marginTop: 8 }}>{CONTROLS.length} controls in the CVA application, matched to ISO/IEC 27001 and Qatar’s NIA. {tested} are built and tested, {CONTROLS.length - tested} is partly built.</p>
        <p className="mu s" style={{ marginTop: 4 }}>Our own check of the main CVA application on {CHECKED}. Matched to the standards by topic, not yet reviewed by an outside auditor.</p>
      </header>
      <div className="two">
        <section className="pn" style={{ padding: "8px 8px" }} aria-label="Controls">
          <table className="tb">
            <thead><tr><th scope="col">Control</th><th scope="col">ISO/IEC 27001:2022</th><th scope="col">NIA area</th><th scope="col">Status</th></tr></thead>
            <tbody>
              {CONTROLS.map((c) => (
                <tr key={c.name} className={c === on ? "go on" : "go"} onClick={() => { setName(c.name); }}>
                  <th scope="row"><button type="button" className="b" aria-pressed={c === on}>{c.name}</button></th>
                  <td><strong>{c.iso}</strong> <span className="mu">{c.isoName}</span></td><td>{c.nia}</td><td><Status c={c} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <div className="co">
          <section className="dk co" style={{ padding: "22px 24px" }} aria-live="polite">
            <div className="ro"><h2 style={{ fontSize: 24 }}>{on.name}</h2></div>
            <p>{on.does}</p>
            <div><p className="mu s">What we tried</p><p className="b">{on.tried}</p></div>
            <div><p className="mu s">What happened</p><p style={st("margin-top: 6px; padding: 12px 14px; border-radius: 12px; background: #000B1F; color: #DFB642; font-weight: 700; font-family: ui-monospace, Consolas, monospace; overflow-wrap: anywhere")}>{on.result}</p></div>
            <p className="mu s">Automatic check: {on.evidence}</p>
            {on.left && <p className="s" style={st("padding-top: 12px; border-top: 1px solid #33578F")}>{on.left}</p>}
          </section>
          {NEXT.map(([when, items]) => (
            <section key={when} className="pn"><h2>{when}</h2><ul style={st("margin: 8px 0 0; padding-left: 20px; line-height: 1.6")}>{items.map((i) => <li key={i}>{i}</li>)}</ul></section>
          ))}
        </div>
      </div>
      <Foot />
    </main>
  );
}
