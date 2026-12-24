import { Badge, Foot } from "../../../components/ui.tsx";

const SCREENS = ["Report inbox", "Upload", "Review workspace", "Valuer scorecard", "Portfolio, stress, revaluation", "Compliance check, Standards", "Audit log"];
// CVA-SPEC.md §4.1. The Portfolio and Compliance columns are of the mockup only (docs/plan/mockup-screens.md).
const ACCESS: [string, ...boolean[]][] = [
  ["Reviewer", true, true, true, false, false, false, false],
  ["Head of Valuation", true, true, true, true, true, true, false],
  ["Auditor (read-only)", true, false, true, true, true, true, true],
  ["Credit Risk", false, false, false, false, false, false, false],
  ["Admin", false, false, false, false, false, false, false],
];

export default function Access(): React.JSX.Element {
  return (
    <main className="main fade" style={{ padding: "40px 48px 14px" }}>
      <h1 className="h1">Who sees each screen</h1>
      <section className="pn" style={{ padding: "8px 10px" }}>
        <table className="tb" style={{ fontSize: 17 }}>
          <thead><tr><th scope="col">Role</th>{SCREENS.map((s) => <th key={s} scope="col">{s}</th>)}</tr></thead>
          <tbody>{ACCESS.map(([role, ...can]) => <tr key={role}><th scope="row" style={{ height: 66 }}>{role}</th>{can.map((yes, i) => <td key={SCREENS[i]}><Badge kind={yes ? "ok" : "no"} icon={yes ? "✓" : "–"}>{yes ? "Yes" : "No"}</Badge></td>)}</tr>)}</tbody>
        </table>
      </section>
      <p className="ph" style={{ fontSize: 17 }}>Open question: the spec does not say what Credit Risk and Admin see after they sign in. Both can sign in, but none of these screens is open to them. The spec also lets Admin run the audit check, with no screen for it yet.</p>
      <Foot />
    </main>
  );
}
