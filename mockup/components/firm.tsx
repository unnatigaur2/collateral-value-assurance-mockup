import { useRouter } from "next/navigation";
import { shownFirms } from "../data/activity.ts";
import { VALS } from "../data/canvas.ts";
import { deviations, firmOf, isExpired, isFlagged, recentValuations } from "../data/firms.ts";
import { useSession } from "./session.tsx";
import { st } from "./st.ts";
import { Badge } from "./ui.tsx";
import { firmName } from "../data/names.ts";

const MEASURES: [string, number][] = [["Share of value", 2], ["90% interval", 4], ["Over +10%", 5], ["Second valuation variance", 6], ["High per upload", 7], ["Historic defects", 8], ["Median days", 9], ["Over 10-day SLA", 10], ["GV-01 count", 11]];
const SHORT_LIST = [6, 7, 8, 11];
export const PanelBadge = ({ code }: { code: string }): React.JSX.Element => (isExpired(code) ? <Badge kind="no" icon="✕">Expired</Badge> : <Badge kind="ok" icon="✓">On panel</Badge>);

/** A firm's figures: beside the chart, or as a page of its own when full. */
export function Firm({ code, full }: { code: string; full: boolean }): React.JSX.Element | null {
  const router = useRouter();
  const { activity } = useSession();
  const d = firmOf(code, shownFirms(activity));
  if (!d) return null;
  const v = (i: number): string => `${d[i]}${i === 2 ? "%" : ""}`;
  const big: [string, string, string][] = [["Mean deviation", v(3), `90% interval ${v(4)}`], ["Valuations", v(1), `${v(2)} of portfolio value`], ["Over +10%", v(5), "of applicable valuations"], ["Median turnaround", `${v(9)} days`, `${v(10)} over the 10-day SLA`]];
  if (full) big.push(["Historic defects", v(8), d[7] === "—" ? "no uploads yet" : `${d[7]} high per uploaded report`]);
  const measures = MEASURES.filter(([, i]) => full || SHORT_LIST.includes(i)).map(([k, i]) => <div key={k} className="kv"><span className="mu">{k}</span><strong>{v(i)}</strong></div>);
  return (
    <section className="co" aria-label="Firm detail">
      <div className="dk" style={st("padding: 22px 24px; display: flex; flex-direction: column; gap: 14px")}>
        <div className="ro"><h2 style={{ fontSize: 19, letterSpacing: "-.035em" }}>{full ? "Panel status and results" : firmName(code)}</h2><span className="end"><PanelBadge code={code} /></span></div>
        {isFlagged(d) && <p className="sev amber" style={{ whiteSpace: "normal", padding: "10px 14px" }}><b aria-hidden="true">◆</b>Consistent positive variance vs market evidence — review recommended</p>}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 14 }}>
          {big.map(([k, value, sub]) => <div key={k}><strong style={st("display: block; font-size: 20px; line-height: 1.1; letter-spacing: -.04em")}>{value}</strong><span className="b s">{k}</span><br /><span className="mu s">{sub}</span></div>)}
        </div>
      </div>
      <div className="pn"><h2>Deviation over time</h2><Scatter code={code} full={full} /><p className="mu s">Darker dots are more than 10% above the median. Illustrative sample.</p></div>
      {!full && <div className="pn">{measures}<button type="button" className="btn lime" style={{ marginTop: 10 }} onClick={() => { router.push(`/valuers/${code}`); }}>Open firm detail</button></div>}
      {full && (
        <div className="two">
          <div className="pn" style={{ padding: "18px 10px 10px" }}>
            <h2 style={{ padding: "0 12px 8px" }}>Recent valuations</h2>
            <div style={{ overflowX: "auto" }}>
              <table className="tb" style={{ minWidth: 640 }}>
                <thead><tr><th scope="col">Property</th><th scope="col">Date</th><th scope="col" className="n">Value, QAR</th><th scope="col" className="n">Rate</th><th scope="col" className="n">Deviation</th><th scope="col" className="n">Turnaround</th></tr></thead>
                <tbody>{recentValuations(code).map(([id, name, date, ...figures]) => <tr key={id}><th scope="row">{id}<br /><span className="mu s">{name}</span></th><td>{date}</td>{figures.map((t, i) => <td key={i} className="n">{t}</td>)}</tr>)}</tbody>
              </table>
            </div>
            <p className="mu s" style={{ padding: "10px 12px" }}>{VALS.length} of {d[1]} valuations shown. Rate in QAR per sqm.</p>
          </div>
          <div className="pn"><h2 style={{ paddingBottom: 8 }}>All measures</h2>{measures}</div>
        </div>
      )}
    </section>
  );
}

function Scatter({ code, full }: { code: string; full: boolean }): React.JSX.Element {
  const width = full ? 1100 : 390, n = full ? 60 : 38;
  // V03 sits well above the median, so its scale starts there.
  const [levels, zero, unit] = isFlagged(firmOf(code) ?? []) ? [[0, 10, 20], 176, 7.4] : [[-10, 0, 10], 104, 6.2];
  const y = (v: number): number => zero - v * unit;
  const quarters = full ? ["Q3 2024", "Q1 2025", "Q3 2025", "Q1 2026", "Q3 2026"] : ["Q3 2024", "Q3 2025", "Q3 2026"];
  return (
    <svg viewBox={`0 0 ${width} 230`} role="img" aria-label={`Deviation from the peer median for ${firmName(code)}, Q3 2024 to Q3 2026`} style={{ width: "100%", height: "auto", display: "block", fontSize: 12, fontWeight: 500 }}>
      {levels.map((v) => <g key={v}><line x1="58" x2={width} y1={y(v)} y2={y(v)} stroke="var(--ln)" /><text x="50" y={y(v) + 5} textAnchor="end" fill="var(--mu)">{v ? `${v > 0 ? "+" : "−"}${Math.abs(v)}%` : "Median"}</text></g>)}
      {deviations(code, n).map((v, i) => <circle key={i} cx={(70 + (i * (width - 90)) / n).toFixed(1)} cy={y(v).toFixed(1)} r="6" style={{ fill: v > 10 ? "var(--g1)" : "#8FB9F0" }} />)}
      {quarters.map((q, i) => <text key={q} x={60 + (i * (width - 120)) / (quarters.length - 1)} y="226" fill="var(--mu)">{q}</text>)}
    </svg>
  );
}
