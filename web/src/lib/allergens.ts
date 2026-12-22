import rulesJson from "@models/rules/allergens.json";
import type { Mark } from "./expiry";
import { wholeWords } from "./words";

/** From models/rules/allergens.json, shared with the app. */
export type AllergenRules = typeof rulesJson;
export type Allergen = AllergenRules["allergens"][number];
export type AllergenStatus = "BAD" | "WARN" | "GOOD" | "NOT_FOUND";

export interface AllergenResult {
  contains: Allergen[];
  may: Allergen[];
  status: AllergenStatus;
  marks: Mark[];
}

/** Finds allergens in read lines; anything in a "may contain" sentence counts as traces only. */
export function readAllergens(lines: string[], rules: AllergenRules = rulesJson): AllergenResult {
  const contains = new Set<string>();
  const may = new Set<string>();
  const marks: Mark[] = [];
  let sawList = false;
  // A "may contain" phrase runs to the end of its sentence, which can be on a later line.
  let carry = false;
  lines.forEach((raw, n) => {
    const line = raw.toUpperCase();
    if (rules.listWords.some((w) => !wholeWords(line, w).next().done)) sawList = true;
    const starts = rules.mayWords.map((w) => line.indexOf(w)).filter((i) => i >= 0);
    const mayFrom = carry ? 0 : starts.length ? Math.min(...starts) : Infinity;
    const stop = mayFrom === Infinity ? -1 : line.indexOf(".", mayFrom);
    const mayTo = stop < 0 ? Infinity : stop;
    carry = mayFrom !== Infinity && stop < 0;
    for (const a of rules.allergens) for (const w of a.words) for (const [start, end] of wholeWords(line, w)) {
      const traces = start >= mayFrom && start <= mayTo;
      (traces ? may : contains).add(a.id);
      if (!marks.some((m) => m.line === n && m.start === start && m.end === end)) {
        marks.push({ line: n, start, end, kind: traces ? "MAY" : "ALLERGEN" });
      }
    }
  });
  for (const id of contains) may.delete(id);
  const status: AllergenStatus = contains.size ? "BAD" : may.size ? "WARN" : sawList ? "GOOD" : "NOT_FOUND";
  return {
    contains: rules.allergens.filter((a) => contains.has(a.id)),
    may: rules.allergens.filter((a) => may.has(a.id)),
    status,
    marks,
  };
}
