// Deviation history and recent valuations per firm. V03's come from the Version 2 canvas;
// those of the other 11 firms are made up from the firm's own figures in FIRM.
import { FIRM, VALS } from "./canvas.ts";
import { money, signed } from "./calc.ts";

export const num = (t: string): number => (t === "—" ? -99 : parseFloat(t.replace("−", "-")));
export const firmOf = (code: string, firms: string[][] = FIRM): string[] | undefined => firms.find((f) => f[0] === code);
export const intervalOf = (f: string[]): [number, number] => {
  const [a = 0, b = 0] = (f[4] ?? "").replaceAll("−", "-").split(" to ").map(parseFloat);
  return [a, b];
};
/** FR-6-8: 20 or more valuations and an interval that starts above +5%. */
export const isFlagged = (f: string[]): boolean => Number(f[1]) >= 20 && intervalOf(f)[0] > 5;
export const isExpired = (code: string): boolean => code === "V11";

const random = (i: number): number => { const x = Math.sin(i * 91.7 + 7.319) * 43758.5453; return x - Math.floor(x); };
const seedOf = (code: string): number => (code === "V03" ? 0 : Number(code.slice(1)) * 1000);

export function deviations(code: string, n: number): number[] {
  const mean = num(firmOf(code)?.[3] ?? "0"), seed = seedOf(code), spread = code === "V03" ? 8.4 : 10;
  return Array.from({ length: n }, (_, i) => mean + (random(seed + i) + random(seed + i + 99) + random(seed + i + 200) - 1.5) * spread);
}

// property, median rate, area. No rate: income-producing, so no benchmark.
const STOCK: [string, number, number][] = [["Apartment, Lusail", 14_700, 118], ["Villa, Al Waab", 8_050, 840], ["Apartment, Al Gharrafa", 9_120, 104], ["Vacant land, Al Wakra", 3_420, 1_250], ["Shop, Al Sadd", 0, 9_600_000], ["Apartment, The Pearl", 17_890, 131], ["Residential building, Al Rayyan", 0, 18_200_000]];
const DATES = ["19 Oct 2026", "7 Oct 2026", "23 Sep 2026"];

/** Property, name, date, value, rate, deviation, turnaround. */
export function recentValuations(code: string): string[][] {
  if (code === "V03") return VALS;
  const k = Number(code.slice(1)), days = Number(firmOf(code)?.[9]);
  return DATES.map((date, i) => {
    const [name, median, size] = STOCK[(k + i * 3) % STOCK.length] ?? ["", 0, 0];
    const rate = Math.round(median * (1 + deviations(code, 60)[59 - i]! / 100));
    const value = Math.round((rate ? rate * size : size * (0.8 + k / 30)) / 10_000) * 10_000;
    return [`PROP-${String(1000 + k * 67 + i * 13).padStart(4, "0")}`, name, date, money(value), rate ? Math.round(value / size).toLocaleString("en-US") : "—", rate ? signed((value / size / median - 1) * 100, 1) : "Not applicable", `${days + i - 1} days`];
  });
}

export const GROUPS: [string, string, number][] = [["GRP-0118", "6 properties, mainly Valuer V03", 91], ["GRP-0742", "4 properties, mainly Valuer V05", 84]];
export const COLUMNS = ["Firm", "Volume", "Share of value", "Mean deviation", "90% interval", "Over +10%", "2nd val. variance", "Red per upload", "Historic defects", "Median days", "Over 10-day SLA", "GV-01 count", "Panel"];

/** The whole scorecard as a CSV file (FR-6-10). */
export function scorecardCsv(firms: string[][]): string {
  const rows = firms.map((f) => [`Valuer ${f[0]}`, ...f.slice(1).map((c, i) => (i === 1 ? `${c}%` : c)), isExpired(f[0] ?? "") ? "Expired" : "On panel"]);
  const cell = (t: string): string => `"${t.replaceAll("−", "-").replace("—", "").replaceAll('"', '""')}"`;
  return `${[COLUMNS, ...rows].map((r) => r.map(cell).join(",")).join("\r\n")}\r\n`;
}
