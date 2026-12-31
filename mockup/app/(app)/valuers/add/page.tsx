"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { saveFile } from "../../../../components/files.ts";
import { useSession } from "../../../../components/session.tsx";
import { Badge } from "../../../../components/ui.tsx";
import { ValuerDocs } from "../../../../components/valuer-docs.tsx";
import { DOCS_ASKED, FIRMS, addValuer, docId, docProblem, hasAccess, missing, profileOf, userOf, usersOf, type DocKind, type ValuerDoc } from "../../../../data/valuers.ts";
import { firmName, loginOf } from "../../../../data/names.ts";

type Chosen = ValuerDoc & { bytes: Uint8Array };

/** T47: the Head adds a valuer of a panel firm, with the documents, and sends a simulated invitation. */
export default function AddValuer(): React.JSX.Element | null {
  const router = useRouter();
  const { role, activity, act, wide } = useSession();
  const isHead = role === "Head of Valuation";
  const [firm, setFirm] = useState(""), [name, setName] = useState(""), [email, setEmail] = useState(""), [checked, setChecked] = useState(false);
  const [docs, setDocs] = useState<Chosen[]>([]), [wrong, setWrong] = useState<Partial<Record<DocKind, string>>>({});
  const [sent, setSent] = useState(""), [open, setOpen] = useState("");
  useEffect(() => { if (!isHead) router.replace("/valuers"); }, [isHead, router]);
  if (!isHead) return null;

  const row = FIRMS.find((f) => f.code === firm);
  const input = { firm, name, email, docs: docs.map(({ kind, file, type }) => ({ kind, file, type })) };
  const why = missing(activity, input, checked);
  const clear = (): void => { setFirm(""); setName(""); setEmail(""); setChecked(false); setDocs([]); setWrong({}); };
  const choose = async (kind: DocKind, file: File): Promise<void> => {
    const bytes = new Uint8Array(await file.arrayBuffer()), result = docProblem(file.size, bytes);
    setWrong((old) => ({ ...old, [kind]: "text" in result ? result.text : undefined }));
    if ("type" in result) setDocs((old) => [...old.filter((d) => d.kind !== kind), { kind, file: file.name, type: result.type, bytes }]);
  };
  const send = async (): Promise<void> => {
    const user = userOf(firm);
    for (const d of docs) await saveFile(docId(user, d.kind), d.bytes);
    act((a, who, at) => addValuer(a, input, checked, who, isHead, at));
    setSent(user);
    clear();
  };
  const done = sent ? profileOf(activity, sent) : undefined;
  return (
    <main className="main fade">
      <header className="ro" style={{ alignItems: "flex-end" }}>
        <div><h1 className="h1">Add valuer</h1><p className="mu" style={{ fontSize: 14, marginTop: 8 }}>Give a valuer of a firm on the bank’s panel access to CVA.</p></div>
        <button type="button" className="btn end" onClick={() => { router.push("/valuers"); }}>Back to scorecard</button>
      </header>
      {done && (
        <section className="pn co" style={{ flex: "none", gap: 10 }} role="status" aria-label="Invitation sent">
          <div className="ro"><Badge kind="ok" icon="✓">Invitation sent</Badge><strong>{done.name}, {firmName(done.firm)}</strong></div>
          <p>The valuer signs in with the username <strong>{loginOf(done.user, activity.valuers)}</strong>. The invitation is simulated: no email was sent, and any password works in this prototype.</p>
          <div className="ro"><button type="button" className="btn" onClick={() => { router.push("/revaluation"); }}>Go to the Revaluation list</button><button type="button" className="btn" onClick={() => { setSent(""); }}>Add another valuer</button></div>
        </section>
      )}
      {!done && (
        <form className="two" style={{ flex: "none", gridTemplateColumns: wide ? "minmax(0,1fr) minmax(0,1fr)" : "minmax(0,1fr)" }} aria-label="Add valuer" onSubmit={(e) => { e.preventDefault(); if (!why) void send(); }}>
          <section className="pn co" style={{ gap: 14 }} aria-label="Firm and valuer">
            <h2>1. Firm and valuer</h2>
            <div className="co" style={{ gap: 4 }}><label htmlFor="av-firm" className="b s">Valuer firm</label>
              <select id="av-firm" className="fld" value={firm} onChange={(e) => { setFirm(e.target.value); setChecked(false); }}>
                <option value="">Choose a firm from the panel</option>
                {FIRMS.map((f) => { const has = hasAccess(activity, f.code); return <option key={f.code} value={f.code} disabled={f.expired || has}>{firmName(f.code)}{f.expired ? " – Panel status expired" : has ? " – Has access" : ""}</option>; })}
              </select>
            </div>
            {row && (
              <div aria-label="Panel register" role="group">
                <div className="kv"><span>Registration number</span><strong>{row.registration}</strong></div>
                <div className="kv"><span>Valid until</span><strong>{row.until}</strong></div>
                <p className="feed" style={{ marginTop: 6 }}>Simulated feed — panel register format</p>
              </div>
            )}
            <div className="co" style={{ gap: 4 }}><label htmlFor="av-name" className="b s">Name of the valuer</label><input id="av-name" className="fld" autoComplete="off" maxLength={80} value={name} onChange={(e) => { setName(e.target.value); }} /></div>
            <div className="co" style={{ gap: 4 }}><label htmlFor="av-mail" className="b s">Email address</label><input id="av-mail" className="fld" type="email" autoComplete="off" maxLength={120} value={email} onChange={(e) => { setEmail(e.target.value); }} /></div>
            <p className="mu s">Use fictional names and files only.</p>
          </section>
          <section className="pn co" style={{ gap: 0 }} aria-label="Documents">
            <h2 style={{ paddingBottom: 10 }}>2. Documents</h2>
            {DOCS_ASKED.map(({ kind, name: label, needed }) => {
              const has = docs.find((d) => d.kind === kind);
              return (
                <div key={kind} className="kv" style={{ alignItems: "center", padding: "12px 0" }}>
                  <span style={{ minWidth: 0 }}><strong>{label}</strong> <span className="mu s">{needed ? "Needed" : "Optional"}</span><br />
                    {wrong[kind] ? <span className="s" role="alert" style={{ color: "var(--red)" }}>{wrong[kind]}</span> : <span className="mu s" style={{ overflowWrap: "anywhere" }}>{has ? `✓ ${has.file}` : "PDF, JPG or PNG, up to 10 MB"}</span>}
                  </span>
                  <label className="btn" style={{ flex: "none", cursor: "pointer" }}>{has ? "Replace" : "Choose file"}<input className="sr" type="file" accept=".pdf,.jpg,.jpeg,.png" aria-label={`Choose file: ${label}`} onChange={(e) => { const file = e.target.files?.[0]; if (file) void choose(kind, file); e.target.value = ""; }} /></label>
                </div>
              );
            })}
            <p className="mu s" style={{ padding: "4px 0 14px" }}>Sample list. The bank decides which documents it needs. The files stay in this browser and are not sent anywhere.</p>
            <label className="ro" style={{ flexWrap: "nowrap", alignItems: "flex-start", cursor: "pointer", paddingBottom: 14 }}><input type="checkbox" checked={checked} disabled={!row} onChange={(e) => { setChecked(e.target.checked); }} style={{ flex: "none", width: 20, height: 20, accentColor: "var(--g1)" }} /><span>I compared the licence with the registration number and date in the panel register.</span></label>
            <button type="submit" className="btn main1" disabled={!!why}>Send invitation</button>
            <p className="mu s" role="status" style={{ marginTop: 8 }}>{why || "The invitation is simulated: no email is sent."}</p>
          </section>
        </form>
      )}
      <section className="pn" style={{ flex: "none", padding: "14px 6px 8px", overflowX: "auto" }} aria-label="Valuers with access">
        <h2 style={{ padding: "0 12px 6px" }}>Valuers with access</h2>
        <table className="tb">
          <thead><tr>{["Firm", "Valuer", "Username", "Status", "Documents"].map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
          <tbody>
            {usersOf(activity).map((user) => profileOf(activity, user)).map((v) => v && (
              <tr key={v.user}><th scope="row">{firmName(v.firm)}</th><td>{v.name}<br /><span className="mu s">{v.email}</span></td><td>{loginOf(v.user, activity.valuers)}</td><td>{v.joined ? <Badge kind="ok" icon="✓">Active</Badge> : <Badge kind="info" icon="●">Invited</Badge>}</td>
                <td>{v.docs.length ? <button type="button" className="btn" aria-expanded={open === v.user} aria-label={`Documents of ${firmName(v.firm)}`} onClick={() => { setOpen(open === v.user ? "" : v.user); }}>{open === v.user ? "Close" : `Show ${v.docs.length}`}</button> : <span className="mu">None on file</span>}</td></tr>
            ))}
          </tbody>
        </table>
      </section>
      {usersOf(activity).filter((user) => user === open).map((user) => profileOf(activity, user)).map((v) => v && <section key={v.user} className="pn" style={{ flex: "none" }} aria-label={`Documents of ${firmName(v.firm)}`}><h2 style={{ paddingBottom: 8 }}>Documents of {firmName(v.firm)}</h2><ValuerDocs v={v} /></section>)}
    </main>
  );
}
