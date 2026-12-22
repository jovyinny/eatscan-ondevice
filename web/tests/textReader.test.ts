import { describe, expect, it } from "vitest";
import { boxesFrom, charList, ctcDecode } from "@/lib/textReader";

describe("text reader steps", () => {
  it("finds two text blocks in reading order and scales them to the photo", () => {
    const w = 20, h = 10;
    const prob = new Float32Array(w * h);
    const fill = (x0: number, y0: number, x1: number, y1: number) => {
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) prob[y * w + x] = 0.9;
    };
    fill(10, 1, 18, 4); // right, top
    fill(1, 6, 9, 9); // left, lower
    const boxes = boxesFrom(prob, w, h, 200, 100);
    expect(boxes).toHaveLength(2);
    expect(boxes[0][1]).toBeLessThan(boxes[1][1]);
    expect(boxes.every(([l, t, r, b]) => l >= 0 && t >= 0 && r <= 200 && b <= 100 && r > l && b > t)).toBe(true);
  });

  it("drops weak or tiny regions", () => {
    const prob = new Float32Array(100).fill(0.35);
    expect(boxesFrom(prob, 10, 10, 10, 10)).toHaveLength(0);
  });

  it("decodes CTC: blanks and repeats collapse", () => {
    const chars = charList("A\nB\n");
    // steps: A A blank A B  -> "AAB"
    const seq = [1, 1, 0, 1, 2];
    const classes = chars.length;
    const scores = new Float32Array(seq.length * classes);
    seq.forEach((c, t) => (scores[t * classes + c] = 0.9));
    expect(ctcDecode(scores, seq.length, classes, chars).text).toBe("AAB");
    expect(chars[chars.length - 1]).toBe(" ");
  });
});
