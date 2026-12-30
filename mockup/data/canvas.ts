// Sample data for the mockup, copied from the Version 2 canvas. All figures are illustrative.
// Added for the mockup: the values and dates of R2, R5, R7 and R8, the index change of R2, and the quote of each finding.
import type { Field } from "./fields.ts";

export type Severity = "red" | "amber" | "info";
/** Key of a quote in reports.json. */
export type QuoteId = string;
export interface Finding {
  sev: Severity; rule: string; title: string; text: string;
  q?: QuoteId; sys?: number; feed?: string; note?: string;
  figs?: [string, string][]; src?: [string, string, QuoteId][];
  // Drawings of an uploaded report's finding. Those of the samples are in FLOW and GAP.
  flow?: Flow; gap?: GapData;
}
export type Flow = [op: string, label: string, value: string, unit: string, q?: QuoteId][];
export type GapData = [number, number, string, string, string, string, string, string];
/** What only a report uploaded by the user has. */
export interface Own {
  file: string; title?: string; fields: Field[]; skipped: [rule: string, name: string, why: string][]; passed: string[];
  match: string | null; // the sample report with the same property
  loan?: string; // the loan of the revaluation request it was sent for
  gates: Partial<Record<string, { title: string; text: string }>>; // tabs without figures, with the reason
}
export interface Report {
  id: string; prop: string; v: string; m: string; t: number;
  value?: string; date?: string; busy?: number; f: Finding[]; own?: Own;
}
/** The user's title, or else the property type and district. */
export const titleOf = (r: Report): string => r.own?.title ?? r.prop;
const F = (sev: Severity, rule: string, title: string, text: string, x: Partial<Finding> = {}): Finding => ({ sev, rule, title, text, ...x });

export const NA = 'Not applicable: income-producing asset — a sales-rate benchmark is not a meaningful indicator; rent/yield evidence is a pilot item.';

export const REPORTS: Report[] = [
  { id: 'R1', prop: 'Villa, Al Waab', v: 'V05', m: 'Market / comparison', t: 10, value: 'QAR 7,650,000.00', date: '10 Nov 2026', f: [
    F('red', 'RC-01', 'Stated value differs from rate × area', 'The adopted rate times the plot area does not give the stated value. The tolerance is 0.5%.', { q: 'value', figs: [['7,650,000.00', 'Stated, QAR'], ['7,200,000.00', 'Recalculated, QAR'], ['+6.25%', 'Difference']], src: [['Stated value', 'QAR 7,650,000', 'value'], ['Adopted rate', 'QAR 8,000 per sqm', 'rate'], ['Plot area', '900.00 sqm', 'area']] }),
    F('red', 'CK-24', 'Value in words differs from figures', 'The value written in words is lower than the value in figures.', { q: 'words', figs: [['7,200,000', 'In words, QAR'], ['7,650,000', 'In figures, QAR']], src: [['Value in words', '7,200,000', 'words'], ['Value in figures', '7,650,000', 'value']] }),
    F('amber', 'GV-01', 'Third consecutive valuation by the same firm', 'Valuer V05 also valued this property on 14 May 2025 and 20 Mar 2024.', { q: 'firm', figs: [['3', 'In a row'], ['3', 'Limit']], src: [['Valuer named in report', 'Valuer V05', 'firm']], note: 'Limit: Placeholder — to be set by bank policy.' })] },
  { id: 'R2', prop: 'Apartment, Lusail', v: 'V02', m: 'Market / comparison', t: 14, value: 'QAR 1,800,000.00', date: '3 Nov 2026', f: [
    F('red', 'CK-06', 'Inspection too long before valuation date', 'The inspection took place 8 months before the valuation date. The limit is 90 days.', { q: 'inspection', src: [['Inspection', '2 Mar 2026', 'inspection'], ['Valuation date', '3 Nov 2026', 'vdate']] }),
    F('red', 'CK-19', 'Comparables are too old', '2 of 3 comparables are more than 18 months old.', { q: 'comps' }),
    F('amber', 'BM-04', 'Market moved −9.6% since the comparables', 'The district index fell by more than the 8% limit between the comparables and the valuation date.', { q: 'comps' }),
    F('amber', 'CK-23', 'District trend not addressed', 'The market commentary does not address the decline in this district.', { q: 'market' })] },
  { id: 'R3', prop: 'Apartment, The Pearl', v: 'V03', m: 'Market / comparison', t: 18, value: 'QAR 3,150,000.00', date: '10 Nov 2026', f: [
    F('red', 'BM-01', 'Rate is 24.0% above the median', 'The report’s rate sits at P92 of 148 peer sales.', { q: 'value', src: [['Stated value', 'QAR 3,150,000', 'value'], ['Unit area', '142.00 sqm', 'area']], figs: [['22,183', 'This report, QAR per sqm'], ['17,890', 'Peer median, QAR per sqm']] }),
    F('red', 'BM-03', 'All comparables are at or above P75', 'The three comparables sit at P86, P89 and P93 of the peer sales.', { q: 'comps' }),
    F('amber', 'BM-04', 'Market moved −12.0% since the comparables', 'The limit is 8% in either direction.', { q: 'comps' }),
    F('amber', 'CK-23', 'District trend not addressed', 'The market commentary does not address the decline in this district.', { q: 'market' })] },
  { id: 'R4', prop: 'Shop, Al Sadd', v: 'V07', m: 'Income / investment capitalisation', t: 22, value: 'QAR 13,400,000.00', date: '5 Nov 2026', f: [
    F('red', 'RC-04', 'Vacancy missing from net operating income', 'Occupancy is 90%, but the NOI makes no allowance for vacancy.', { q: 'occupancy', src: [['Occupancy', '90%', 'occupancy'], ['Net operating income', 'QAR 1,000,000', 'noi']] }),
    F('red', 'RC-05', 'NOI ÷ yield differs from stated value', 'NOI of QAR 1,000,000.00 at a yield of 8.00% does not give the stated value.', { q: 'value', src: [['Stated value', 'QAR 13,400,000', 'value'], ['Net operating income', 'QAR 1,000,000', 'noi'], ['Yield', '8.00%', 'yield']], figs: [['13,400,000.00', 'Stated, QAR'], ['12,500,000.00', 'Recalculated, QAR'], ['+7.20%', 'Difference']] }),
    F('red', 'CK-22', 'Special assumption not disclosed', 'The value relies on “assumed fully let”, but this is not listed as a special assumption.', { q: 'assumed', src: [['Calculation', 'assumed fully let', 'assumed'], ['Special assumptions', 'none listed', 'special']] }),
    F('info', 'BM-NA', 'Benchmark not applicable', NA, { sys: 1 })] },
  { id: 'R5', prop: 'Vacant land, Al Wakra', v: 'V11', m: 'Market / comparison', t: 26, value: 'QAR 35,000,000.00', date: '12 Nov 2026', f: [
    F('red', 'CK-10', 'Firm not on the panel at report date', 'The firm’s panel status had expired by the report date.', { q: 'firm', feed: 'panel register', src: [['Valuer named in report', 'Valuer V11', 'firm'], ['Report date', '15 Nov 2026', 'rdate']] }),
    F('red', 'CK-12', 'Independence statement missing', 'The report contains no independence or conflict statement.', { sys: 1 }),
    F('amber', 'BM-02', 'One comparable could not be verified', 'Its quoted reference does not appear in any bulletin.', { q: 'comp3' }),
    F('amber', 'GV-03', 'Second valuation needed', 'Exposure is above the threshold and there is no second valuation in the last 12 months.', { sys: 1, figs: [['24,500,000.00', 'Exposure, QAR'], ['20,000,000.00', 'Threshold, QAR']], note: 'Threshold: Placeholder — to be set by bank policy.' })] },
  { id: 'R6', prop: 'Office building, West Bay', v: 'V08', m: 'Income / DCF', t: 30, value: 'QAR 50,000,000.00', date: '12 Nov 2026', f: [
    F('red', 'VR-02', 'Value is 22.0% above the second valuation', 'Variance above 20% is high.', { q: 'value', figs: [['50,000,000.00', 'This report, QAR'], ['41,000,000.00', 'Second valuation, QAR']] }),
    F('info', 'BM-NA', 'Benchmark not applicable', NA, { sys: 1 })] },
  { id: 'R7', prop: 'Residential building, Al Rayyan', v: 'V01', m: 'Income / investment capitalisation', t: 34, value: 'QAR 24,000,000.00', date: '9 Nov 2026', f: [F('info', 'BM-NA', 'Benchmark not applicable', NA, { sys: 1 })] },
  { id: 'R8', prop: 'Apartment, Al Gharrafa', v: 'V09', m: 'Market / comparison', t: 38, value: 'QAR 990,000.00', date: '6 Nov 2026', f: [F('red', 'CK-19', 'Comparables are too old', 'The comparables are 20 months old. More than 18 months is high.', { q: 'comps' })] },
  { id: 'R9', prop: 'No matching property found', v: '', m: 'Income / investment capitalisation', t: 46, busy: 1, f: [] }
];

/** The names on screen. The rules and CVA-SPEC.md call them red and amber. */
export const SEV: Record<Severity, [icon: string, text: string]> = { red: ['▲', 'High'], amber: ['◆', 'Medium'], info: ['●', 'Info'] };

export const GROUP: Record<string, string> = { CK: 'Checklist', RC: 'Recalculation', BM: 'Benchmark', VR: 'Variance', GV: 'Governance' };

export const FEED: Record<string, string> = { BM: 'MoJ bulletin', VR: 'collateral system', GV: 'collateral system' };

export const FOOT: string = 'Synthetic demo data · Simulated external feeds · Appbay Technologies';

export const SHORT: Record<string, string> = { 'R1RC-01': 'Value off by 6.25%', 'R1CK-24': 'Words differ from figures', 'R1GV-01': 'Third time, same valuer', 'R2CK-06': 'Inspection too early', 'R2CK-19': 'Old comparables', 'R2BM-04': 'Market moved', 'R2CK-23': 'Trend not addressed', 'R3BM-01': '24.0% above median', 'R3BM-03': 'High comparables', 'R3BM-04': 'Market moved −12.0%', 'R3CK-23': 'Trend not addressed', 'R4RC-04': 'Vacancy missing', 'R4RC-05': 'Value off by 7.20%', 'R4CK-22': 'Assumption not disclosed', 'R5CK-10': 'Panel status expired', 'R5CK-12': 'No independence statement', 'R5BM-02': 'Unverified comparable', 'R5GV-03': 'Second valuation needed', 'R6VR-02': '22.0% above second valuation', 'R8CK-19': 'Old comparables' };

// group, field, value, quote id, page, quote, state (v verified, u unverified, n not found)
export const DATA: [string, string, string, QuoteId | "", number, string, "v" | "u" | "n"][] = [['Property', 'District', 'Al Waab', 'district', 6, 'situated in Al Waab', 'v'], ['Property', 'Property type', 'Villa (residence)', 'ptype', 6, 'a detached villa', 'v'], ['Property', 'Plot no.', 'PLOT-0101', 'plot', 7, 'Plot No. PLOT-0101', 'v'], ['Property', 'Plot area', '900.00 sqm (plot)', 'area', 9, 'plot area of 900 sq m', 'v'], ['Property', 'Tenure', 'Freehold', 'tenure', 8, 'held freehold', 'v'], ['Property', 'Permitted use', 'Residential', '', 8, 'residential use only', 'u'], ['Property', 'Reinstatement value', 'Not found', '', 0, '', 'n'],
  ['Valuation', 'Market value', 'QAR 7,650,000.00', 'value', 16, 'the Market Value is QAR 7,650,000', 'v'], ['Valuation', 'Value in words', '7,200,000', 'words', 18, 'Seven million two hundred thousand Qatari Riyals', 'v'], ['Valuation', 'Adopted rate', 'QAR 8,000.00 per sqm', 'rate', 15, 'we have adopted a rate of QAR 8,000 per sq m', 'v'],
  ['Dates', 'Valuation date', '10 Nov 2026', 'vdate', 1, '10 Nov 2026', 'v'], ['Valuer', 'Firm', 'Valuer V05', 'firm', 2, 'prepared by Valuer V05', 'v']];

export const FLOW: Record<string, Flow> = { 'R1RC-01': [['', 'Plot area', '900.00', 'sqm', 'area'], ['×', 'Adopted rate', '8,000.00', 'QAR per sqm', 'rate'], ['=', 'Recalculated', '7,200,000.00', 'QAR']], 'R4RC-05': [['', 'NOI', '1,000,000.00', 'QAR', 'noi'], ['÷', 'Yield', '8.00%', 'per annum', 'yield'], ['=', 'Recalculated', '12,500,000.00', 'QAR']] };

// larger, smaller, labels, tip, comparison text
export const GAP: Record<string, GapData> = {
  'R1RC-01': [7650000, 7200000, '7,650,000.00', '7,200,000.00', 'Stated, QAR', 'Recalculated, QAR', '+6.25%', 'stated against recalculated'],
  'R1CK-24': [7650000, 7200000, '7,650,000', '7,200,000', 'In figures, QAR', 'In words, QAR', '450,000', 'QAR between figures and words'],
  'R4RC-05': [13400000, 12500000, '13,400,000.00', '12,500,000.00', 'Stated, QAR', 'Recalculated, QAR', '+7.20%', 'stated against recalculated'],
  'R5GV-03': [24500000, 20000000, '24,500,000.00', '20,000,000.00', 'Exposure, QAR', 'Threshold, QAR', '4,500,000', 'QAR above the threshold'],
  'R6VR-02': [50000000, 41000000, '50,000,000.00', '41,000,000.00', 'This report, QAR', 'Second valuation, QAR', '+22.0%', 'against the second valuation'],
  'R3BM-01': [22183, 17890, '22,183', '17,890', 'This report, per sqm', 'Peer median, per sqm', '+24.0%', 'against the peer median']
};

export const TOPGAP: Record<string, string> = { R1: 'RC-01', R3: 'BM-01', R4: 'RC-05', R5: 'GV-03', R6: 'VR-02' };

export const HIST: [string, number, number, string][] = [['20 Mar 2024', 0, 6980000, 'Collateral system, superseded'], ['14 May 2025', 420, 7050000, 'Collateral system, current'], ['10 Nov 2026', 965, 7650000, 'This report (uploaded)']];

export const STAGES: string[] = ['Virus scan', 'Reading pages', 'OCR', 'Extracting fields', 'Classifying method', 'Running checks', 'Recalculating', 'Benchmarking', 'Ready'];

// code, volume, share, mean deviation, interval, over +10%, second valuation variance, red per upload, defects, median days, over SLA, GV-01 count
export const FIRM: string[][] = `V03|214|10.4|+12.1%|11.6 to 12.6|69%|8.9%|2.0|4|6|0%|5
V07|158|7.2|+2.2%|1.4 to 3.0|9%|5.1%|3.0|61|19|100%|3
V05|181|8.8|+0.6%|0.0 to 1.2|3%|3.2%|2.0|5|7|0%|6
V09|169|8.1|+0.4%|−0.2 to 1.0|3%|3.0%|1.0|6|8|0%|2
V01|192|9.5|+0.3%|−0.3 to 0.9|2%|2.8%|0.0|4|7|0%|4
V12|160|7.9|+0.2%|−0.4 to 0.8|2%|3.4%|—|5|6|0%|2
V04|175|8.6|+0.1%|−0.5 to 0.7|2%|3.1%|—|3|8|0%|3
V11|121|5.9|0.0%|−0.7 to 0.7|2%|2.9%|2.0|4|7|0%|1
V02|188|9.2|−0.1%|−0.7 to 0.5|2%|3.3%|2.0|6|9|0%|3
V08|172|8.7|−0.3%|−0.9 to 0.3|2%|4.0%|1.0|5|8|0%|4
V06|164|8.0|−0.4%|−1.0 to 0.2|1%|2.7%|—|4|6|0%|2
V10|156|7.7|−0.5%|−1.1 to 0.1|1%|3.5%|—|5|9|0%|3`.split('\n').map((l) => l.split('|'));

export const VALS: string[][] = [['PROP-0388', 'Apartment, The Pearl', '14 Oct 2026', '2,840,000.00', '20,286', '+13.4%', '6 days'], ['PROP-0921', 'Apartment, Lusail', '2 Oct 2026', '1,960,000.00', '16,333', '+11.2%', '5 days'], ['PROP-1410', 'Office building, West Bay', '21 Sep 2026', '38,500,000.00', '—', 'Not applicable', '7 days']];

// Version 2 names R1 here. In the mockup R1 is uploaded by the user, so these entries name R4.
export const AUD: string[][] = [['4,218', '10:04:51', 'auditor1', 'Access', 'Viewed report', 'Report R4'], ['4,217', '10:03:12', 'auditor1', 'Security', 'Signed in', 'Session'], ['4,216', '09:58:40', 'head1', 'Access', 'Exported scorecard CSV', 'Valuer scorecard'], ['4,215', '09:55:02', 'head1', 'Access', 'Viewed scorecard', 'Valuer scorecard'], ['4,214', '09:54:30', 'head1', 'Security', 'Signed in', 'Session'], ['4,213', '09:31:18', 'reviewer1', 'Access', 'Viewed page 16', 'Report R4'], ['4,212', '09:24:44', 'system', 'Change', 'Report ready', 'Report R4'], ['4,211', '09:22:07', 'reviewer1', 'Change', 'Uploaded report', 'Report R4'], ['4,210', '09:09:21', 'reviewer1', 'Security', 'Signed in', 'Session']];

export const report = (id: string): Report | undefined => REPORTS.find((r) => r.id === id);
export const firmName = (v: string): string => (/^V\d{2}$/.test(v) ? `Valuer ${v}` : v);
export const count = (r: Report, s: Severity): number => r.f.filter((x) => x.sev === s).length;
export const fmt = (n: number): string => n.toLocaleString("en-US");
