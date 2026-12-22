import rulesJson from "@models/rules/water.json";
import type { Mark } from "./expiry";
import { wholeWords } from "./words";

/** From models/rules/water.json, shared with the app. Limits are in mg/L. */
export interface Mineral {
  id: string;
  name: string;
  words: string[];
  warnAbove?: number;
  badAbove?: number;
}
export interface WaterRules {
  ph: { min: number; max: number };
  minerals: Mineral[];
}
export type WaterStatus = "GOOD" | "WARN" | "BAD" | "NOT_FOUND";

export interface WaterResult {
  ph: number | null;
  values: { mineral: Mineral; value: number }[];
  /** Ids of what is out of range: "PH" or a mineral id. */
  flags: string[];
  status: WaterStatus;
  marks: Mark[];
}

// "pH at 25°C 7.2": the temperature is not the pH.
const TEMPERATURE = /(?:AT\s*)?\d+(?:\.\d+)?\s*°\s*C/g;
const PH = /(?<![A-Z0-9])PH(?![A-Z0-9])[^0-9\n]{0,20}?(\d+(?:\.\d+)?)/;
const VALUE = /^\s*[:=]?\s*(\d+(?:\.\d+)?)/;

/** Reads pH and mineral values from a water label, then flags what is outside the rules. */
export function readWater(lines: string[], rules: WaterRules = rulesJson): WaterResult {
  let ph: number | null = null;
  const values = new Map<string, { mineral: Mineral; value: number }>();
  const marks: Mark[] = [];
  // Longest words first so "MG2+" wins over "MG".
  const words = rules.minerals.flatMap((m) => m.words.map((w) => [w, m] as const)).sort((a, b) => b[0].length - a[0].length);
  lines.forEach((raw, n) => {
    // Same length as the read line so marks still point at it.
    const line = raw.toUpperCase().replace(/(\d),(\d)/g, "$1.$2").replace(TEMPERATURE, (t) => " ".repeat(t.length));
    const p = PH.exec(line);
    if (p && ph === null) {
      const v = Number(p[1]);
      if (v >= 0 && v <= 14) {
        ph = v;
        marks.push({ line: n, start: p.index, end: p.index + p[0].length, kind: "VALUE" });
      }
    }
    const taken: [number, number][] = [];
    for (const [word, mineral] of words) {
      for (const [start, end] of wholeWords(line, word)) {
        if (taken.some(([a, b]) => start >= a && start < b)) continue;
        const num = VALUE.exec(line.slice(end));
        if (!num) continue;
        taken.push([start, end + num[0].length]);
        if (!values.has(mineral.id)) {
          values.set(mineral.id, { mineral, value: Number(num[1]) });
          marks.push({ line: n, start, end: end + num[0].length, kind: "VALUE" });
        }
      }
    }
  });
  // Listed in the rules order, whatever order the label was read in.
  const all = rules.minerals.flatMap((m) => (values.has(m.id) ? [values.get(m.id)!] : []));
  const bad = all.filter((v) => v.mineral.badAbove !== undefined && v.value > v.mineral.badAbove).map((v) => v.mineral.id);
  const warn = all.filter((v) => v.mineral.warnAbove !== undefined && v.value > v.mineral.warnAbove).map((v) => v.mineral.id);
  const phValue = ph as number | null;
  if (phValue !== null && (phValue < rules.ph.min || phValue > rules.ph.max)) warn.push("PH");
  const status: WaterStatus = phValue === null && !all.length ? "NOT_FOUND" : bad.length ? "BAD" : warn.length ? "WARN" : "GOOD";
  const flagged = new Set([...bad, ...warn]);
  return { ph: phValue, values: all, flags: ["PH", ...rules.minerals.map((m) => m.id)].filter((id) => flagged.has(id)), status, marks };
}
