import { describe, expect, it } from "vitest";
import allergenCases from "@models/rules/allergens_cases.json";
import foodCases from "@models/rules/foods_cases.json";
import nutritionCases from "@models/rules/nutrition_cases.json";
import waterCases from "@models/rules/water_cases.json";
import { readAllergens } from "../src/lib/allergens";
import { cleanFoods, decodeYolo, fromHalf, nonMaxSuppress, readFoods, toHalf, type Detection } from "../src/lib/foods";
import { readNutrition, rowsOf } from "../src/lib/nutrition";
import { readWater } from "../src/lib/water";

// The same cases the app's unit tests run.
describe("allergen rules", () => {
  it.each(allergenCases)("$name", (c) => {
    const r = readAllergens(c.lines);
    expect(r.contains.map((a) => a.id).sort()).toEqual([...c.contains].sort());
    expect(r.may.map((a) => a.id).sort()).toEqual([...c.may].sort());
    expect(r.status).toBe(c.status);
  });

  it("marks point at the words", () => {
    expect(readAllergens(["Contains: wheat.", "May contain sesame"]).marks).toEqual([
      { line: 0, start: 10, end: 15, kind: "ALLERGEN" },
      { line: 1, start: 12, end: 18, kind: "MAY" },
    ]);
  });
});

describe("water rules", () => {
  it.each(waterCases)("$name", (c) => {
    const r = readWater(c.lines);
    expect(r.ph).toBe(c.ph);
    expect(Object.fromEntries(r.values.map((v) => [v.mineral.id, v.value]))).toEqual(c.values);
    expect(r.flags).toEqual(c.flags);
    expect(r.status).toBe(c.status);
  });
});

describe("food rules", () => {
  it.each(foodCases)("$name", (c) => {
    const r = readFoods(c.detections);
    expect(Object.fromEntries(r.items.map((i) => [i.food.id, i.count]))).toEqual(c.items);
    expect(r.kcal).toBe(c.kcal);
    expect(r.status).toBe(c.status);
  });

  it("one name per item and no whole-photo boxes", () => {
    const orange: Detection = { cls: 49, score: 0.8, box: [0, 0, 100, 100] };
    const sameAsApple: Detection = { cls: 47, score: 0.5, box: [5, 5, 100, 100] };
    const wholeBowl: Detection = { cls: 46, score: 0.6, box: [0, 0, 1000, 1000] };
    const apple: Detection = { cls: 47, score: 0.7, box: [500, 500, 600, 600] };
    expect(cleanFoods([sameAsApple, wholeBowl, orange, apple], 1000, 1000)).toEqual([orange, apple]);
    expect(cleanFoods([wholeBowl], 1000, 1000)).toEqual([wholeBowl]);
  });

  it("overlapping boxes of one food count once", () => {
    const a: Detection = { cls: 47, score: 0.9, box: [0, 0, 100, 100] };
    const b: Detection = { cls: 47, score: 0.6, box: [5, 5, 100, 100] };
    const c: Detection = { cls: 49, score: 0.5, box: [5, 5, 100, 100] };
    expect(nonMaxSuppress([b, c, a], 0.45)).toEqual([a, c]);
  });

  it("half floats round trip", () => {
    for (const v of [0, 0.5, 1, 114 / 255, 0.1234, 640, -2]) expect(fromHalf(toHalf(v))).toBeCloseTo(v, 2);
  });

  it("decodes a box back into photo pixels", () => {
    // One anchor, two classes; a 1280 x 640 photo is scaled by 0.5 and padded 160 px top and bottom.
    const data = new Float32Array([320, 320, 100, 50, 0.1, 0.8]);
    expect(decodeYolo(data, 6, 1, 1280, 640, 0.3, 0.45)).toEqual([{ cls: 1, score: expect.closeTo(0.8, 5), box: [540, 270, 740, 370] }]);
  });
});

describe("water order", () => {
  it("lists values in the rules order", () => {
    expect(readWater(["Sodium 6 Magnesium 9 Calcium 32"]).values.map((v) => v.mineral.id)).toEqual(["CALCIUM", "MAGNESIUM", "SODIUM"]);
  });
});

describe("nutrition rules", () => {
  it.each(nutritionCases.rows)("$name", (c) => {
    expect(rowsOf(c.boxes.map((b) => ({ text: b.text, confidence: 1, box: b.box as [number, number, number, number] })))).toEqual(c.rows);
  });
  it.each(nutritionCases.labels)("$name", (c) => {
    const r = readNutrition(c.rows);
    expect(r.energy).toBe(c.energy);
    expect(r.serving).toBe(c.serving);
    expect(r.per100).toBe(c.per100);
    expect(Object.fromEntries(r.values.map((v) => [v.nutrient.id, v.amount]))).toEqual(c.values);
    expect(Object.fromEntries(r.values.filter((v) => v.level).map((v) => [v.nutrient.id, v.level]))).toEqual(c.levels);
    expect(r.status).toBe(c.status);
  });
});
