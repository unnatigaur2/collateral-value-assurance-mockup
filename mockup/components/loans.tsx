import { LIMIT, LIMIT_NOTE, isNear, isOver, pct } from "../data/loans.ts";
import { Badge } from "./ui.tsx";

/** Loan-to-value with its state against the sample limit, in words and colour. */
export function LtvBadge({ n }: { n: number }): React.JSX.Element {
  return isOver(n) ? <Badge kind="red" icon="▲">{pct(n)} over</Badge> : isNear(n) ? <Badge kind="amber" icon="◆">{pct(n)} close</Badge> : <Badge kind="ok" icon="✓">{pct(n)}</Badge>;
}
export function LimitNote(): React.JSX.Element {
  return <p className="mu s">Loan-to-value is the outstanding loan divided by the current accepted value. Limit {LIMIT}%. {LIMIT_NOTE}.</p>;
}
export function LoanFeed(): React.JSX.Element {
  return <div className="ro" style={{ gap: 8 }}><span className="feed">Simulated feed — collateral system format</span></div>;
}
/** A figure with its name, on a plain panel. */
export function Figure({ name, value, note, look = "" }: { name: string; value: string; note: string; look?: string }): React.JSX.Element {
  return <div className={`tile ${look}`} style={{ transform: "none" }}><span className="b">{name}</span><strong style={{ fontSize: 42 }}>{value}</strong><span className="mu s">{note}</span></div>;
}
