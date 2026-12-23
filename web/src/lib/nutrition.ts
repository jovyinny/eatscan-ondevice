import rulesJson from "@models/rules/nutrition.json";
import type { TextLine } from "./textReader";
import { wholeWords } from "./words";

/** From models/rules/nutrition.json, shared with the app. `dv` is the daily amount behind "% Daily Value". */
export interface Nutrient {
  id: string;
  name: string;
  words: string[];
  unit: string;
  dv?: number;
  high100g?: number;
  low100g?: number;
  /** Any amount over this is high, whatever the serving; trans fat uses 0. */
  highAbove?: number;
  good?: boolean;
  highTip?: string;
  lowTip?: string;
}
export interface NutritionRules {
  lowDv: number;
  highDv: number;
  advice?: string;
  nutrients: Nutrient[];
}
export type Level = "LOW" | "MODERATE" | "HIGH";
export type NutritionStatus = "GOOD" | "WARN" | "NOT_FOUND";

export interface NutrientValue {
  nutrient: Nutrient;
  amount: number;
  dv: number | null;
  level: Level | null;
}
export interface NutritionResult {
  energy: number | null;
  serving: string | null;
  per100: boolean;
  values: NutrientValue[];
  status: NutritionStatus;
  advice: string;
}

export const nutritionRules = rulesJson as NutritionRules;

/** Nutrients that are high and better kept low: the ones worth a tip. */
export const highsOf = (r: NutritionResult) => r.values.filter((v) => v.level === "HIGH" && !v.nutrient.good);

const mid = (l: TextLine) => (l.box[1] + l.box[3]) / 2;

/** Groups read pieces that sit at the same height into table rows, each read left to right. */
export const rowsOf = (lines: TextLine[]): string[] => rowGroups(lines).map((r) => r.map((i) => lines[i].text.trim()).join(" "));

/** Indexes of read pieces that sit at the same height, top to bottom, each row left to right. */
export function rowGroups(lines: TextLine[]): number[][] {
  const rows: { mid: number; height: number; items: number[] }[] = [];
  const at = (i: number) => mid(lines[i]);
  for (const i of lines.map((_, i) => i).sort((a, b) => at(a) - at(b))) {
    const height = lines[i].box[3] - lines[i].box[1];
    const row = rows.find((r) => Math.abs(r.mid - at(i)) <= Math.min(r.height, height) / 2);
    if (!row) rows.push({ mid: at(i), height, items: [i] });
    else {
      row.items.push(i);
      row.mid = row.items.reduce((s, j) => s + at(j), 0) / row.items.length;
    }
  }
  return rows.sort((a, b) => a.mid - b.mid).map((r) => r.items.sort((a, b) => lines[a].box[0] - lines[b].box[0]));
}

const NUM = String.raw`\d+(?:\.\d+)?`;
// A number followed by % is a daily value, never the amount.
const AFTER = new RegExp(String.raw`^[\s:.\-]*<?\s*(${NUM})(?![\d.])(?!\s*%)\s*(KCAL|KJ|MCG|MG|G)?(?![A-Z])`);
const BEFORE = new RegExp(String.raw`(${NUM})\s*(MCG|MG|G)\s*$`);
const PERCENT = new RegExp(String.raw`(${NUM})\s*%`);
const KCAL = new RegExp(String.raw`(${NUM})\s*KCAL`);
const KJ = new RegExp(String.raw`(${NUM})\s*KJ`);
const PER_100 = /(?:PER|POUR|PAR|KWA)\s*100\s*(?:G|ML)/;
const SERVING = /SERVING|PORTION/;
const GRAMS = new RegExp(String.raw`(${NUM})\s*(G|ML)(?![A-Z])`, "g");

/** Upper case, comma decimals as points, and a read "O" before a unit taken as zero ("Og" is 0g). */
const clean = (row: string) =>
  row.toUpperCase().replace(/(\d),(\d)/g, "$1.$2").replace(/(?<![A-Z0-9])O(?=\s*(?:MG|G)(?![A-Z]))/g, "0");

const num = (v: number) => String(Math.round(v * 100) / 100);

function levelOf(n: Nutrient, amount: number, dv: number | null, per100: boolean, rules: NutritionRules): Level | null {
  if (n.highAbove !== undefined) return amount > n.highAbove ? "HIGH" : "LOW";
  if (dv !== null) return dv >= rules.highDv ? "HIGH" : dv <= rules.lowDv ? "LOW" : "MODERATE";
  if (per100 && n.high100g !== undefined && n.low100g !== undefined) {
    return amount > n.high100g ? "HIGH" : amount <= n.low100g ? "LOW" : "MODERATE";
  }
  return null;
}

/** Reads a nutrition table row by row, then rates each nutrient low, moderate or high. */
export function readNutrition(rows: string[], rules: NutritionRules = nutritionRules): NutritionResult {
  const lines = rows.map(clean);
  const per100 = lines.some((l) => PER_100.test(l));
  let serving: string | null = null;
  for (const l of lines.filter((l) => SERVING.test(l))) {
    const last = [...l.matchAll(GRAMS)].at(-1);
    if (last) { serving = `${num(Number(last[1]))} ${last[2].toLowerCase()}`; break; }
  }
  let energy: number | null = null;
  const found = new Map<string, NutrientValue>();
  const words = rules.nutrients.flatMap((n) => n.words.map((w) => [w, n] as const)).sort((a, b) => b[0].length - a[0].length);
  for (const line of lines) {
    const taken: [number, number][] = [];
    for (const [word, nutrient] of words) {
      for (const [start, end] of wholeWords(line, word)) {
        if (taken.some(([s, e]) => start >= s && start < e)) continue;
        taken.push([start, end]);
        if (found.has(nutrient.id) || (nutrient.id === "ENERGY" && energy !== null)) continue;
        const rest = line.slice(end);
        if (nutrient.id === "ENERGY") {
          const kcal = KCAL.exec(line)?.[1];
          const kj = KJ.exec(line)?.[1];
          const plain = AFTER.exec(rest)?.[1];
          energy = kcal ? Math.round(Number(kcal)) : kj ? Math.round(Number(kj) / 4.184) : plain ? Math.round(Number(plain)) : null;
          continue;
        }
        // "Includes 7g Added Sugars": the amount can come before the name.
        const m = AFTER.exec(rest) ?? BEFORE.exec(line.slice(0, start));
        if (!m) continue;
        const amount = Number(m[1]);
        const printed = PERCENT.exec(rest)?.[1];
        const dv = printed !== undefined ? Number(printed) : nutrient.dv && !per100 ? (amount / nutrient.dv) * 100 : null;
        found.set(nutrient.id, { nutrient, amount, dv: dv === null ? null : Math.round(dv), level: levelOf(nutrient, amount, dv, per100, rules) });
      }
    }
  }
  const values = rules.nutrients.flatMap((n) => found.get(n.id) ?? []);
  const status: NutritionStatus =
    values.length === 0 && energy === null ? "NOT_FOUND" : values.some((v) => v.level === "HIGH" && !v.nutrient.good) ? "WARN" : "GOOD";
  return { energy, serving, per100, values, status, advice: rules.advice ?? "" };
}
