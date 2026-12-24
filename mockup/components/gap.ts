import { GAP, report, type Severity } from "../data/canvas.ts";

export interface Gap { cls: string; width: string; v1: string; v2: string; k1: string; k2: string; tip: string; vs: string; aria: string }

/** The bar that compares a stated figure with its reference. */
export function gapOf(id: string, rule: string | undefined): Gap | null {
  const g = GAP[id + (rule ?? "")];
  if (!g) return null;
  const [large, small, v1, v2, k1, k2, tip, vs] = g;
  const sev: Severity | undefined = report(id)?.f.find((f) => f.rule === rule)?.sev;
  return { cls: `gap ${sev ?? ""}`, width: `${(small / large) * 100}%`, v1, v2, k1, k2, tip, vs, aria: `${k1} ${v1}, ${k2} ${v2}` };
}
