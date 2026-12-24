"use client";

import { useRouter } from "next/navigation";
import { Firm } from "./firm.tsx";
import { Foot } from "./ui.tsx";

export function FirmScreen({ code }: { code: string }): React.JSX.Element {
  const router = useRouter();
  return (
    <main className="main fade">
      <header className="ro" style={{ alignItems: "flex-end" }}>
        <div><h1 className="h1">Valuer {code}</h1><p className="mu" style={{ fontSize: 17, marginTop: 8 }}>Firm detail. Reviewer decision support, based on simulated market evidence.</p></div>
        <button type="button" className="btn end" onClick={() => { router.push("/valuers"); }}>Back to scorecard</button>
      </header>
      <div className="ro" style={{ gap: 8 }}>{["panel register", "MoJ bulletin", "collateral system"].map((f) => <span key={f} className="feed">Simulated feed — {f} format</span>)}</div>
      <Firm code={code} full />
      <Foot />
    </main>
  );
}
