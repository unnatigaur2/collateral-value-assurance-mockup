import { st } from "../../../components/st.ts";
import { Badge, Foot } from "../../../components/ui.tsx";
import { NA } from "../../../data/canvas.ts";

// badge kind, icon, badge, title, text, note
const STATES: [string, string, string, string, string, string][] = [
  ["info", "●", "BM-NA", "Not applicable", NA.replace("Not applicable: income", "Income"), "R4, R6 and R7"],
  ["no", "–", "No finding", "Not comparable on feed basis", "The report gives no area on the basis the feed uses for this property type, so no subject rate is shown.", "A message, not a finding"],
  ["no", "–", "BM-03 not checked", "Not checked — no comparables on feed basis", "The rest of the benchmark still shows.", ""],
  ["no", "–", "Low confidence", "Few peers found", "Fewer than 10 peers in 12 months. Search widened to 24 months, then to the municipality.", ""],
  ["amber", "◆", "Unverified", "Not checked — input needs confirmation", "The unit area on page 9 could not be verified, so it is not used.", ""],
];

export default function BenchmarkStates(): React.JSX.Element {
  return (
    <main className="main fade" style={{ padding: "40px 48px 14px" }}>
      <h1 className="h1">When the benchmark can’t run as normal</h1>
      <p className="mu" style={{ fontSize: 17 }}>Five states of the Benchmark tab. The app shows one at a time.</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(6, minmax(0,1fr))", gap: 16 }}>
        {STATES.map(([kind, icon, badge, title, text, note], i) => (
          <section key={title} className={i ? "pn co" : "dk co"} style={{ minHeight: 270, padding: 24, gridColumn: `span ${i < 2 ? 3 : 2}` }}>
            <span><Badge kind={kind} icon={icon}>{badge}</Badge></span>
            <p style={st("font-size: 27px; line-height: 1.12; letter-spacing: -.03em; font-weight: 700")}>{title}</p>
            <p className="mu" style={{ fontSize: 16 }}>{text}</p>
            <p className="mu s" style={{ marginTop: "auto" }}>{note}</p>
          </section>
        ))}
      </div>
      <Foot />
    </main>
  );
}
