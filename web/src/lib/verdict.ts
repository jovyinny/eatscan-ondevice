import type { AllergenResult } from "./allergens";
import type { ExpiryResult } from "./expiry";
import type { FoodResult } from "./foods";
import { highsOf, type NutrientValue, type NutritionResult } from "./nutrition";
import type { TextLine } from "./textReader";
import type { WaterResult } from "./water";

/** How a result reads at a glance; the UI maps each to one colour and one mood. */
export type Tone = "GOOD" | "WARN" | "BAD" | "INFO" | "NONE";

/** One found item: a short chip, the text, and a quiet note such as a count or a unit. */
export interface Row {
  chip: string;
  text: string;
  note: string;
  strong: boolean;
  /** A quieter second line under the text. */
  sub?: string;
  /** The food's colour, shared with its boxes. */
  color?: string;
}

export interface Verdict {
  tone: Tone;
  headline: string;
  detail: string;
  rows: Row[];
  /** A short paragraph under the rows, a sentence or two at most. */
  note?: string;
}

const row = (chip: string, text: string, note = "", strong = true): Row => ({ chip, text, note, strong });
const days = (n: number) => (n === 1 ? "1 day" : `${n} days`);
const num = (v: number) => String(Math.round(v * 100) / 100);
const formatDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export function expiryVerdict(r: ExpiryResult, lines: TextLine[]): Verdict {
  const tone: Tone = ({ GOOD: "GOOD", SOON: "WARN", EXPIRED: "BAD", NOT_FOUND: "NONE" } as const)[r.status];
  const days = r.daysLeft ?? 0;
  const [headline, sub] =
    r.status === "NOT_FOUND" ? ["No date found", "Move closer"]
      : r.status === "EXPIRED" ? ["Expired", `${-days} days ago`]
        : days === 0 ? ["Use today", ""]
          : days === 1 ? ["1 day left", ""]
            : [`${days} days left`, ""];
  // One row per kind; the longest reading leads, repeats show as a count.
  const rows = (["EXPIRY", "MADE", "OTHER"] as const).flatMap((kind) => {
    const ms = r.marks.filter((m) => m.kind === kind);
    if (!ms.length) return [];
    const m = ms.reduce((a, b) => (b.end - b.start > a.end - a.start ? b : a));
    const chip = kind === "EXPIRY" ? "Expiry" : kind === "MADE" ? "Made" : "Date";
    return [row(chip, lines[m.line].text.slice(m.start, m.end).trim(), ms.length > 1 ? `×${ms.length}` : "", kind === "EXPIRY")];
  });
  return { tone, headline, detail: [sub, r.expiry ? formatDate(r.expiry) : ""].filter(Boolean).join("  ·  "), rows };
}

const LEVEL = { LOW: "Low", MODERATE: "Moderate", HIGH: "High" } as const;

/** Red when it is high and better low, green when it is in a good place, amber in between. */
function nutrientRow(v: NutrientValue): Row {
  const good = (v.level === "HIGH" && v.nutrient.good) || (v.level === "LOW" && !v.nutrient.good);
  const color = !v.level ? "" : good ? "#5FBF77" : v.level === "HIGH" ? "#EF6F6C" : "#F2C744";
  const amount = `${num(v.amount)} ${v.nutrient.unit}${v.dv !== null ? ` · ${v.dv}%` : ""}`;
  return { ...row(v.level ? LEVEL[v.level] : "", v.nutrient.name, amount, v.level === "HIGH" && !v.nutrient.good), color };
}

/** At most two tips for what is high, then the advice; with nothing high, one tip on what stands out. */
function noteOf(n: NutritionResult): string {
  const highs = [...new Set(highsOf(n).map((v) => v.nutrient.highTip).filter((t): t is string => !!t))].slice(0, 2);
  if (highs.length) return [...highs, n.advice].filter(Boolean).join(" ");
  for (const v of n.values) {
    const tip = v.level === "HIGH" && v.nutrient.good ? v.nutrient.highTip : v.level === "LOW" && v.nutrient.good ? v.nutrient.lowTip : undefined;
    if (tip) return tip;
  }
  return "";
}

const basisOf = (n: NutritionResult) => (n.per100 ? "Per 100 g" : n.serving ? `Per serving · ${n.serving}` : "");

/** Ingredients: allergens lead; a nutrition table adds energy, a row per nutrient and its level. */
export function ingredientsVerdict(r: AllergenResult, n: NutritionResult, lineCount: number): Verdict {
  const contains = r.contains.map((a) => a.name);
  const may = r.may.map((a) => a.name);
  const kcal = n.energy === null ? "" : `${n.energy} kcal${n.per100 ? " per 100 g" : n.serving ? ` per ${n.serving}` : ""}`;
  const highs = highsOf(n).map((v) => v.nutrient.name.toLowerCase());
  const note = noteOf(n);
  const bad = (v: NutrientValue) => (v.level === "HIGH" && !v.nutrient.good ? 0 : 1);
  const rows = [
    ...contains.map((c) => row("Contains", c)),
    ...may.map((m) => row("May", m, "", false)),
    ...[...n.values].sort((a, b) => bad(a) - bad(b)).map(nutrientRow),
  ];
  switch (r.status) {
    case "BAD": return { tone: "BAD", headline: contains.length === 1 ? `Contains ${contains[0]}` : `${contains.length} allergens`, detail: kcal, rows, note };
    case "WARN": return { tone: "WARN", headline: may.length === 1 ? `May contain ${may[0]}` : `May contain ${may.length}`, detail: kcal, rows, note };
    case "GOOD": return { tone: "GOOD", headline: "No allergens found", detail: kcal, rows, note };
  }
  if (n.status !== "NOT_FOUND") {
    return highs.length
      ? { tone: "WARN", headline: `High in ${highs.join(", ")}`, detail: kcal, rows, note }
      : { tone: "INFO", headline: n.energy !== null ? `${n.energy} kcal` : "Nutrition facts", detail: basisOf(n), rows, note };
  }
  // Plenty of text but no list: the camera is close enough, it is pointed at the wrong side.
  return { tone: "NONE", headline: "No list found", detail: lineCount >= 8 ? "Show the ingredients side" : "Move closer", rows };
}

export function waterVerdict(r: WaterResult): Verdict {
  const flagged = new Set(r.flags);
  const tone: Tone = ({ GOOD: "GOOD", WARN: "WARN", BAD: "BAD", NOT_FOUND: "NONE" } as const)[r.status];
  const ph = r.ph;
  const phWord = ph === null ? "" : !flagged.has("PH") ? "Normal" : ph < 7 ? "Acidic" : "Alkaline";
  const high = r.values.filter((v) => flagged.has(v.mineral.id)).map((v) => v.mineral.name);
  const headline = r.status === "NOT_FOUND" ? "No values found"
    : high.length ? `${high[0]} high`
      : ph !== null ? `pH ${num(ph)}`
        : `${r.values.length} values`;
  const detail = r.status === "NOT_FOUND" ? "Move closer"
    : high.length && ph !== null ? `pH ${num(ph)}  ·  ${phWord}`
      : phWord;
  // pH gets a row only when the headline is about something else.
  const rows = [
    ...(ph !== null && high.length ? [row("pH", num(ph), phWord, flagged.has("PH"))] : []),
    ...r.values.map((v) => row(v.mineral.name, num(v.value), "mg/L", flagged.has(v.mineral.id))),
  ];
  return { tone, headline, detail, rows };
}

export function foodVerdict(r: FoodResult, storage: boolean): Verdict {
  if (r.status === "NOT_FOUND") return { tone: "NONE", headline: "No food found", detail: "Move closer", rows: [] };
  if (storage) {
    const soonest = Math.min(...r.items.map((i) => i.food.days));
    return {
      tone: "INFO",
      headline: r.items.length === 1 ? r.items[0].food.name : `${r.items.length} foods`,
      detail: soonest === 1 ? "Use within a day" : `Use within ${soonest} days`,
      rows: [...r.items].sort((a, b) => a.food.days - b.food.days).map((i) => ({ ...row("", i.food.name, days(i.food.days), false), sub: i.food.keep, color: i.food.color })),
    };
  }
  return {
    tone: "INFO",
    headline: `≈ ${r.kcal} kcal`,
    detail: `Protein ${Math.round(r.protein)} g  ·  Carbs ${Math.round(r.carbs)} g  ·  Fat ${Math.round(r.fat)} g`,
    rows: r.items.map((i) => ({ ...row(`×${i.count}`, i.food.name, `${i.food.kcal * i.count} kcal`, false), color: i.food.color })),
  };
}
