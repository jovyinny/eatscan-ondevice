import { describe, expect, it } from "vitest";
import { checkQuality, sharpen, toneTable } from "../src/lib/quality";

/** Same cases as the Android QualityTest, against the shared models/rules/quality.json. */
const side = 64;
const checker = (a: number, b: number) =>
  Array.from({ length: side * side }, (_, i) => ((Math.trunc((i % side) / 4) + Math.trunc(i / side / 4)) % 2 === 0 ? a : b));
const check = (p: number[]) => checkQuality(p, side, side);

describe("photo check", () => {
  it("needs nothing for a sharp, well lit photo", () => {
    const q = check(checker(60, 200));
    expect(q.retake).toBeNull();
    expect(q.fixes).toEqual([]);
  });

  it("fixes the light on a dark photo that still has detail", () => {
    const q = check(checker(5, 35));
    expect(q.retake).toBeNull();
    expect(q.fixes).toEqual(["LIGHT"]);
  });

  it("asks for a retake only when it is almost black", () => expect(check(checker(2, 8)).retake).toBe("TOO_DARK"));

  it("asks for a retake when the photo is flat", () => expect(check(new Array(side * side).fill(128)).retake).toBe("BLURRY"));

  it("reduces some glare and asks for a retake when it is mostly glare", () => {
    const some = checker(60, 200).map((v, i) => (i < (side * side) / 4 ? 255 : v));
    expect(check(some).retake).toBeNull();
    expect(check(some).fixes).toContain("GLARE");
    const most = checker(60, 200).map((v, i) => (i < (side * side * 2) / 3 ? 255 : v));
    expect(check(most).retake).toBe("GLARE");
  });

  it("stretches a dark range to full and lifts the mean", () => {
    const t = toneTable({ mean: 20, low: 5, high: 35, glare: 0, sharpness: 4000 }, ["LIGHT"]);
    expect(t[5]).toBe(0);
    expect(t[35]).toBe(255);
    expect(t[20]).toBeGreaterThanOrEqual(110);
    expect(t[20]).toBeLessThanOrEqual(145);
  });

  it("sharpening raises edge contrast", () => {
    const edge = Array.from({ length: 16 }, (_, i) => (i % 4 < 2 ? 80 : 160));
    const s = sharpen(edge, 4, 4);
    expect(s[5]).toBeLessThan(80);
    expect(s[6]).toBeGreaterThan(160);
  });
});
