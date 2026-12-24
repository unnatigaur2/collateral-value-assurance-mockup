// The text that the inbox search looks in.
import { SHORT, firmName, type Report } from "./canvas.ts";

export const searchText = (r: Report): string =>
  [r.id, r.own?.title ?? "", r.prop, firmName(r.v), r.m, ...r.f.map((f) => `${f.rule} ${f.title} ${SHORT[r.id + f.rule] ?? ""}`)].join(" ").toLowerCase();
