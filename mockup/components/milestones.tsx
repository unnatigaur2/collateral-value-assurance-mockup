import type { Step } from "../data/milestones.ts";

const MARK: Record<Step["state"], [icon: string, spoken: string]> = { done: ["✓", "done"], now: ["●", "current step"], back: ["↩", "sent back"], late: ["!", "overdue"], next: ["", "not reached"] };

/** A status as a row of steps. Icon and words carry the state, not only the colour. */
export function Milestones({ steps }: { steps: Step[] }): React.JSX.Element {
  return (
    <ol className="ms" aria-label="Status">
      {steps.map((s) => (
        <li key={s.name} className={s.state} aria-current={["now", "back", "late"].includes(s.state) ? "step" : undefined}>
          <i aria-hidden="true">{MARK[s.state][0]}</i><span><strong>{s.name}</strong><span className="sr">, {MARK[s.state][1]}</span>{s.note && <small>{s.note}</small>}</span>
        </li>
      ))}
    </ol>
  );
}
