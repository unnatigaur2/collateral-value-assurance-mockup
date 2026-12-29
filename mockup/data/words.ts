// A value written in English words (FR-3-5), dates and numbers in one form (FR-1-8).
const UNITS = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const SCALE: Record<string, number> = { thousand: 1000, million: 1_000_000, billion: 1_000_000_000 };
/** A regular expression for one number word. */
export const NUMBER_WORD = `(?:${[...UNITS, ...TENS.slice(2), "hundred", "and", ...Object.keys(SCALE)].join("|")})\\b`;

export function numberFromWords(text: string): number | null {
  let total = 0, part = 0, seen = false;
  for (const w of text.toLowerCase().split(/[\s-]+/).filter((x) => x && x !== "and")) {
    const unit = UNITS.indexOf(w), ten = TENS.indexOf(w), scale = SCALE[w];
    if (scale) { total += part * scale; part = 0; }
    else if (w === "hundred") part *= 100;
    else if (unit >= 0) part += unit;
    else if (ten > 1) part += ten * 10;
    else return null;
    seen = true;
  }
  return seen ? total + part : null;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTH = "(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sept?(?:ember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)";
export const DATE = `(?:\\d{1,2}(?:st|nd|rd|th)?[\\s.-]+(?:of\\s+)?${MONTH}[\\s.,-]+\\d{4}|${MONTH}\\s+\\d{1,2}(?:st|nd|rd|th)?,?\\s+\\d{4}|\\d{4}-\\d{2}-\\d{2}|\\d{1,2}[/.]\\d{1,2}[/.]\\d{4})`;

/** "10 Nov 2026", or null when the text is not a real date. 05/11/2026 is read day first. */
export function dateOf(text: string): string | null {
  const year = Number(/\d{4}/.exec(text)?.[0]), name = /[A-Z][a-z]{2}/.exec(text)?.[0];
  const rest = text.replace(/\d{4}/, " ").match(/\d{1,2}/g)?.map(Number) ?? [];
  const [day, month] = name ? [rest[0], MONTHS.indexOf(name) + 1] : /^\d{4}/.test(text) ? [rest[1], rest[0]] : [rest[0], rest[1]];
  if (!day || !month || month > 12 || new Date(Date.UTC(year, month - 1, day)).getUTCDate() !== day) return null;
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

export const NUMBER = "\\d(?:[\\d,]*\\d)?(?:\\.\\d+)?";
export const numberOf = (text: string, unit = ""): number => Math.round(Number(text.replaceAll(",", "")) * (/^m/i.test(unit) ? 1_000_000 : 1) * 100) / 100;
export const SQFT = 0.09290304; // sqm in one sq ft
