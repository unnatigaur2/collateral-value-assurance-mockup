import { FOOT, SEV, type Severity } from "../data/canvas.ts";
import { st } from "./st.ts";

export function Badge({ kind, icon, children, style }: { kind: string; icon?: string; children: React.ReactNode; style?: string }): React.JSX.Element {
  return (
    <span className={`sev ${kind}`} style={style ? st(style) : undefined}>
      {icon && <b aria-hidden="true">{icon}</b>}
      {children}
    </span>
  );
}

export function SeverityBadge({ sev, text, style }: { sev: Severity; text?: string; style?: string }): React.JSX.Element {
  return (
    <Badge kind={sev} icon={SEV[sev][0]} style={style}>
      {text ?? SEV[sev][1]}
    </Badge>
  );
}

export function Seg<T extends string>({ label, value, options, onPick, end }: { label: string; value: T; options: [T, string, string?][]; onPick: (v: T) => void; end?: boolean }): React.JSX.Element {
  return (
    <div className={end ? "seg end" : "seg"} role="group" aria-label={label}>
      {options.map(([k, text, aria]) => (
        <button key={k} type="button" className={value === k ? "on" : ""} aria-pressed={value === k} aria-label={aria} onClick={() => { onPick(k); }}>
          {text}
        </button>
      ))}
    </div>
  );
}

export function Icon({ d, size = 22, width = 1.9 }: { d: string; size?: number; width?: number }): React.JSX.Element {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
      <path d={d} />
    </svg>
  );
}

/** A tab without figures, with the reason. */
export function Message({ badge, title, text, children }: { badge?: React.ReactNode; title: string; text: string; children?: React.ReactNode }): React.JSX.Element {
  return (
    <section className="fade co" style={{ flex: "1 1 auto", justifyContent: "center", alignItems: "flex-start", padding: "30px 8%" }}>
      {badge}
      <p style={st("font-size: 46px; line-height: 1.04; letter-spacing: -.04em; font-weight: 700; max-width: 780px")}>{title}</p>
      <p className="mu" style={{ fontSize: 18, maxWidth: 660 }}>{text}</p>
      {children}
    </section>
  );
}

export function Foot(): React.JSX.Element {
  return <footer className="mu s" style={{ marginTop: "auto" }}>{FOOT}</footer>;
}
