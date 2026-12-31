"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { accountOf, useSession } from "../../components/session.tsx";
import { st } from "../../components/st.ts";
import { Badge, SeverityBadge } from "../../components/ui.tsx";
import { accountFor } from "../../data/names.ts";

export default function Login(): React.JSX.Element {
  const { wide, signIn, activity } = useSession();
  const router = useRouter();
  const [user, setUser] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  function submit(event: React.SubmitEvent<HTMLFormElement>): void {
    event.preventDefault();
    const name = accountFor(user, activity.valuers);
    const account = accountOf(activity, name);
    if (!name || !password) setError("Enter your username and password.");
    else if (!account) setError("Sign-in failed. Check your username and password, then try again.");
    else {
      signIn(name);
      router.push(account.home);
    }
  }

  return (
    <main className="fade" style={st(`flex: 1 1 auto; display: grid; grid-template-columns: ${wide ? "1.45fr minmax(420px, 1fr)" : "1fr"}; background: var(--sf); overflow: auto`)}>
      {wide && (
        <div className="dk" style={st("border-radius: 0; display: flex; flex-direction: column; justify-content: center; gap: 56px; padding: 40px 72px; overflow: hidden")}>
          <div>
            <p style={st("font-size: 40px; line-height: 1; letter-spacing: -.045em; font-weight: 700")}>
              Every finding.<br />Its page.<br /><span style={{ color: "#DFB642" }}>Its quote.</span>
            </p>
            <p className="mu" style={st("font-size: 14px; margin-top: 20px")}>Checks on valuation reports, flagged for reviewer decision.</p>
          </div>
          <div className="tilt" style={st("background: #0B2650; border-radius: 24px; padding: 24px 26px; max-width: 560px; display: flex; flex-direction: column; gap: 16px")}>
            <div className="ro"><SeverityBadge sev="red" /><span className="mu">RC-01, page 16</span><span className="mu end">R1 Villa, Al Waab</span></div>
            <p style={st("font-size: 16px; font-weight: 700")}>Stated value differs from rate × area</p>
            <div className="ro" style={st("font-size: 17px; font-weight: 700; letter-spacing: -.02em")}><span>900</span><span className="mu">×</span><span>8,000</span><span className="mu">=</span><span style={{ color: "#DFB642" }}>7,200,000</span></div>
            <div className="gap" style={{ background: "#17376B" }}><i style={st("width: 94.1%; background: #DFB642")} /><i className="x" style={{ width: "5.9%" }} /></div>
            <div className="ro mu s"><span>Report states QAR 7,650,000</span><strong className="end" style={{ color: "#FFFFFF" }}>+6.25%</strong></div>
          </div>
        </div>
      )}
      <div style={st("display: flex; flex-direction: column; justify-content: space-between; gap: 40px; padding: 44px 56px 26px")}>
        <form style={st("display: flex; flex-direction: column; gap: 18px; width: 100%; max-width: 476px; margin: auto")} onSubmit={submit}>
          <p style={st("font-size: 36px; line-height: 1.04; letter-spacing: -.045em; font-weight: 700; margin-bottom: 34px")}>
            Collateral<br />Value<br /><span style={st("display: inline-block; background: #DFB642; color: #1B1B1A; padding: 0 12px 6px; margin: 10px 0 0 -12px; border-radius: 10px")}>Assurance</span>
          </p>
          <h1 style={st("font-size: 16px; letter-spacing: -.02em")}>Sign in to review valuation reports</h1>
          <div style={st("display: flex; flex-direction: column; gap: 6px")}><label className="b" htmlFor="u">Username</label><input id="u" className="fld" style={{ minHeight: 46 }} autoComplete="off" value={user} onChange={(e) => { setUser(e.target.value); }} /></div>
          <div style={st("display: flex; flex-direction: column; gap: 6px")}><label className="b" htmlFor="pw">Password</label><input id="pw" className="fld" style={{ minHeight: 46 }} type="password" autoComplete="off" value={password} onChange={(e) => { setPassword(e.target.value); }} /></div>
          {error && <p role="alert"><Badge kind="red" icon="▲" style="white-space: normal; padding: 11px 14px; font-size: 13px">{error}</Badge></p>}
          <button type="submit" className="btn main1" style={{ minHeight: 46 }}>Sign in</button>
        </form>
        <p className="mu s">Prototype · sample data</p>
      </div>
    </main>
  );
}
