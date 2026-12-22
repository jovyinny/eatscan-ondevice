import rulesJson from "@models/rules/expiry.json";

/** Words and limits shared with the app, from models/rules/expiry.json. */
export type ExpiryRules = typeof rulesJson;
export const expiryRules: ExpiryRules = rulesJson;

export type ExpiryStatus = "GOOD" | "SOON" | "EXPIRED" | "NOT_FOUND";
/** What a marked span is; the UI colours the strong kinds by the result. */
export type MarkKind = "EXPIRY" | "MADE" | "OTHER" | "ALLERGEN" | "MAY" | "VALUE";

/** A date span in one read line. */
export interface Mark {
  line: number;
  start: number;
  end: number;
  kind: MarkKind;
}

/** Dates are plain YYYY-MM-DD strings so they compare and test without time zones. */
export interface ExpiryResult {
  expiry: string | null;
  made: string | null;
  daysLeft: number | null;
  status: ExpiryStatus;
  /** How many separate readings on the pack point to the same expiry date. */
  agree: number;
  marks: Mark[];
}

type Kind = "EXPIRY" | "MADE" | "NONE";
interface Found {
  date: string;
  kind: Kind;
  start: number;
  end: number;
}

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const MON = "(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)[A-Z]*\\.?";
const NUMERIC_DMY = /(?<![0-9])(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})(?![0-9])/g;
const NUMERIC_YMD = /(?<![0-9])(\d{4})[/.-](\d{1,2})[/.-](\d{1,2})(?![0-9])/g;
const DAY_MON_YEAR = new RegExp(`(?<![0-9])(\\d{1,2})\\s*${MON}\\s*(\\d{4}|\\d{2})(?![0-9])`, "g");
const MON_DAY_YEAR = new RegExp(`${MON}\\s*(\\d{1,2}),?\\s+(\\d{4})(?![0-9])`, "g");
const MON_YEAR = new RegExp(`(?<![0-9A-Z])${MON}\\s*(\\d{4})(?![0-9])`, "g");

const pad = (n: number) => String(n).padStart(2, "0");
const year = (y: string) => (y.length === 2 ? 2000 + Number(y) : Number(y));

function date(y: number, m: number, d: number): string | null {
  if (y < 2000 || y > 2099 || m < 1 || m > 12 || d < 1) return null;
  if (d > new Date(Date.UTC(y, m, 0)).getUTCDate()) return null;
  return `${y}-${pad(m)}-${pad(d)}`;
}

const endOfMonth = (y: number, m: number) => date(y, m, new Date(Date.UTC(y, m, 0)).getUTCDate());

const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

/** In runs that look like dates, letters OCR often confuses with digits become digits. */
const repairDigits = (line: string) =>
  line.replace(/[0-9OILSB]{1,4}(?:[/.-][0-9OILSB]{1,4}){1,2}/g, (run) =>
    (run.match(/\d/g)?.length ?? 0) < 2
      ? run
      : run.replace(/[OILSB]/g, (c) => ({ O: "0", I: "1", L: "1", S: "5", B: "8" })[c]!),
  );

const escape = (w: string) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Looks back from a date, on this line and the line before, for an expiry or made word. */
function labelBefore(text: string, at: number, rules: ExpiryRules): Kind {
  const window = text.slice(Math.max(0, at - rules.labelReach - 16), at);
  const near = window.split("\n").slice(-2).join(" ").slice(-(rules.labelReach + 16));
  const lastIndex = (words: string[]) =>
    Math.max(...words.map((w) => {
      const all = [...near.matchAll(new RegExp(`(?<![A-Z])${escape(w)}(?![A-Z])`, "g"))];
      return all.length ? all[all.length - 1].index! : -1;
    }));
  const e = lastIndex(rules.expiryWords);
  const m = lastIndex(rules.madeWords);
  if (e < 0 && m < 0) return "NONE";
  return e > m ? "EXPIRY" : "MADE";
}

/** Reads expiry and made dates from OCR lines, then validates them. Same steps as the app. */
export function readExpiry(lines: string[], today: string, rules = expiryRules): ExpiryResult {
  const text = lines.map((l) => repairDigits(l.toUpperCase())).join("\n");
  const found: Found[] = [];
  const add = (m: RegExpMatchArray, d: string | null) => {
    const start = m.index!;
    const end = start + m[0].length;
    if (!d || found.some((f) => f.start < end && start < f.end)) return;
    found.push({ date: d, kind: labelBefore(text, start, rules), start, end });
  };

  for (const m of text.matchAll(NUMERIC_YMD)) add(m, date(Number(m[1]), Number(m[2]), Number(m[3])));
  for (const m of text.matchAll(NUMERIC_DMY)) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    const dayFirst = a > 12 ? true : b > 12 ? false : rules.dayFirst;
    add(m, dayFirst ? date(year(m[3]), b, a) : date(year(m[3]), a, b));
  }
  for (const m of text.matchAll(DAY_MON_YEAR)) add(m, date(year(m[3]), MONTHS.indexOf(m[2]) + 1, Number(m[1])));
  for (const m of text.matchAll(MON_DAY_YEAR)) add(m, date(Number(m[3]), MONTHS.indexOf(m[1]) + 1, Number(m[2])));
  for (const m of text.matchAll(MON_YEAR)) add(m, endOfMonth(Number(m[2]), MONTHS.indexOf(m[1]) + 1));

  const labelled = found.filter((f) => f.kind === "EXPIRY").map((f) => f.date);
  const made = found.filter((f) => f.kind === "MADE").map((f) => f.date).sort();
  const loose = found.filter((f) => f.kind === "NONE").map((f) => f.date).sort();

  const counts = new Map<string, number>();
  for (const d of labelled) counts.set(d, (counts.get(d) ?? 0) + 1);
  const expiry = [...counts.entries()].reduce<[string, number] | null>((best, e) => (!best || e[1] > best[1] ? e : best), null)?.[0]
    ?? loose[loose.length - 1] ?? null;
  const madeDate = made[0] ?? (loose.length > 1 && loose[0] !== expiry ? loose[0] : null);
  if (!expiry) return { expiry: null, made: madeDate, daysLeft: null, status: "NOT_FOUND", agree: 0, marks: [] };

  const agree = found.filter((f) => f.date === expiry && f.kind !== "MADE").length;
  const days = daysBetween(today, expiry);
  const status: ExpiryStatus = days < 0 ? "EXPIRED" : days <= rules.soonDays ? "SOON" : "GOOD";
  const madeOk = madeDate && madeDate < expiry ? madeDate : null;

  const starts: number[] = [];
  lines.reduce((at, l) => (starts.push(at), at + l.length + 1), 0);
  const marks = found.map((f): Mark => {
    let line = 0;
    while (line + 1 < starts.length && starts[line + 1] <= f.start) line++;
    const kind: MarkKind = f.date === expiry ? "EXPIRY" : f.date === madeOk ? "MADE" : "OTHER";
    return { line, start: f.start - starts[line], end: f.end - starts[line], kind };
  });
  return { expiry, made: madeOk, daysLeft: days, status, agree, marks };
}
