import { GAP, type Report } from "../data/canvas.ts";

export interface Gap { cls: string; width: string; v1: string; v2: string; k1: string; k2: string; tip: string; vs: string; aria: string }

/** The bar that compares a stated figure with its reference. */
export function gapOf(r: Report, rule: string | undefined): Gap | null {
  const f = r.f.find((x) => x.rule === rule), g = f?.gap ?? GAP[r.id + (rule ?? "")];
  if (!g) return null;
  const [large, small, v1, v2, k1, k2, tip, vs] = g;
  return { cls: `gap ${f?.sev ?? ""}`, width: `${(small / large) * 100}%`, v1, v2, k1, k2, tip, vs, aria: `${k1} ${v1}, ${k2} ${v2}` };
}
