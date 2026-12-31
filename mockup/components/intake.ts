// Takes one PDF from the user through the stages of §13.3, in the browser.
import { MAX_BYTES, MAX_PAGES } from "../data/activity.ts";
import { STAGES } from "../data/canvas.ts";
import { extract, isValuation, type Extract } from "../data/extract.ts";
import { readPages } from "../data/read.ts";
import { openPdf } from "./files.ts";

export interface Job { key: number; file: string; state: "waiting" | "running" | "ready" | "refused"; stage: number; notes: Record<string, string>; text: string; title?: string; id?: string; /** The report number, when the file is a new version. */ of?: string; /** Set when a valuer sends the file. */ assignment?: string; /** The valuer's firm, when a valuer sends the file. */ firm?: string }
/** A file with the title that the user typed. */
export interface Pick { file: File; title: string }
/** What stays in the list when the user leaves the Upload page. */
export const going = (jobs: Job[]): Job[] => jobs.filter((j) => j.state === "waiting" || j.state === "running");
/** The list when a valuer sends `next`: it takes the place of the refused files for the same assignment or report. The bank's own list stays as it is. */
export const retried = (jobs: Job[], next: Job): Job[] => jobs.filter((j) => !(next.firm && j.state === "refused" && j.firm === next.firm && j.assignment === next.assignment && (next.assignment || j.of === next.of)));
/** A file that is refused, with the message for the user. */
export class Refused extends Error {}

const SHOWN_MS = 420; // each stage stays visible for a moment
const pause = (): Promise<void> => new Promise((done) => { setTimeout(done, SHOWN_MS); });
export const NO_TEXT = "This PDF has no readable text. It may be a scan, or it was made with Print to PDF. This prototype has no OCR. Export the PDF again from the original document.";
export const OTHER_PLOT = "This PDF is for another plot, or states no plot number. Upload it as a new report.";

export function precheck(file: File): string {
  if (!/\.pdf$/i.test(file.name)) return "Only PDF files are accepted.";
  if (file.size > MAX_BYTES) return "The file is larger than 50 MB. Upload a smaller PDF.";
  return "";
}

/** Reads and checks the file. Throws Refused when it cannot be used. */
export async function intake(file: File, step: (stage: number, notes?: Record<string, string>) => void): Promise<{ bytes: Uint8Array; x: Extract }> {
  step(0, { "Virus scan": "Simulated" });
  const bytes = new Uint8Array(await file.arrayBuffer());
  await pause();
  // The name can be wrong, so the content decides (a PDF may have a few bytes before its header).
  if (!new TextDecoder("latin1").decode(bytes.subarray(0, 1024)).includes("%PDF-")) throw new Refused("This is not a PDF file, although its name ends in .pdf.");
  step(1);
  const doc = await openPdf(bytes).catch((error: unknown) => {
    const name = error instanceof Error ? error.name : "";
    if (name === "PasswordException") throw new Refused("The PDF is protected with a password. Remove the password and upload it again.");
    if (name === "InvalidPDFException" || name === "FormatError") throw new Refused("The PDF is damaged and could not be opened. Export or scan it again.");
    throw error;
  });
  try {
    if (doc.numPages > MAX_PAGES) throw new Refused(`The PDF has ${doc.numPages} pages. The limit is ${MAX_PAGES}.`);
    const pages = await readPages(doc, (n, total) => { if (n % 5 === 0 || n === total) step(1, { "Reading pages": `${n} of ${total}` }); }).catch(() => { throw new Refused("The PDF is damaged: not every page could be read. Export or scan it again."); });
    const scans = pages.filter((p) => p.scan).length;
    await pause();
    if (scans === pages.length) throw new Refused(NO_TEXT);
    step(2, { "Reading pages": `${pages.length} pages`, OCR: scans ? `Not run, ${scans} scanned` : "Not needed" });
    await pause();
    step(3);
    const x = extract(pages);
    await pause();
    if (!isValuation(x, pages)) throw new Refused("This does not look like a valuation report, so no checks were run. It has too few of the values that every valuation report states, such as the valuation date, the market value and the plot number.");
    return { bytes, x };
  } finally { void doc.loadingTask.destroy(); }
}

/** The checks themselves take no noticeable time; their stages are shown one by one. */
export async function lastStages(step: (stage: number) => void): Promise<void> {
  for (let stage = 4; stage < STAGES.length; stage++) { step(stage); await pause(); }
}
