/**
 * PaddleOCR steps shared by the scan worker: the detector's map becomes text boxes,
 * the recogniser's scores become characters. Same maths as the app's TextReader.
 */

/** One read line; box is left, top, right, bottom in photo pixels. */
export interface TextLine {
  text: string;
  confidence: number;
  box: [number, number, number, number];
}

export interface BoxOptions {
  thresh: number;
  boxThresh: number;
  unclip: number;
}

export const BOX_DEFAULTS: BoxOptions = { thresh: 0.3, boxThresh: 0.5, unclip: 1.6 };

/** Groups connected pixels above the threshold into boxes, grows each a little, scales to the photo. */
export function boxesFrom(prob: Float32Array, w: number, h: number, photoW: number, photoH: number, o = BOX_DEFAULTS) {
  const seen = new Uint8Array(prob.length);
  const stack = new Int32Array(prob.length);
  const boxes: [number, number, number, number][] = [];
  for (let start = 0; start < prob.length; start++) {
    if (prob[start] <= o.thresh || seen[start]) continue;
    let top = 0;
    stack[top++] = start;
    seen[start] = 1;
    let minX = w, minY = h, maxX = 0, maxY = 0, sum = 0, n = 0;
    while (top > 0) {
      const i = stack[--top];
      const x = i % w, y = (i / w) | 0;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      sum += prob[i];
      n++;
      for (const j of [i - w, i + w, x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1]) {
        if (j >= 0 && j < prob.length && !seen[j] && prob[j] > o.thresh) {
          seen[j] = 1;
          stack[top++] = j;
        }
      }
    }
    const bw = maxX + 1 - minX, bh = maxY + 1 - minY;
    if (Math.min(bw, bh) < 3 || sum / n < o.boxThresh) continue;
    const d = (bw * bh * o.unclip) / (2 * (bw + bh));
    const sx = photoW / w, sy = photoH / h;
    const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.trunc(v)));
    boxes.push([
      clamp((minX - d) * sx, 0, photoW - 1),
      clamp((minY - d) * sy, 0, photoH - 1),
      clamp((maxX + 1 + d) * sx, 1, photoW),
      clamp((maxY + 1 + d) * sy, 1, photoH),
    ]);
  }
  // Reading order: rows top to bottom, then left to right.
  return boxes.sort((a, b) => Math.round(a[1] / 20) - Math.round(b[1] / 20) || a[0] - b[0]);
}

/** CTC greedy decode: best class per step, drop blanks (0) and repeats. */
export function ctcDecode(scores: Float32Array, steps: number, classes: number, chars: string[]) {
  let text = "", conf = 0, count = 0, prev = 0;
  for (let t = 0; t < steps; t++) {
    let best = 0, bestScore = -1;
    for (let c = 0; c < classes; c++) {
      const v = scores[t * classes + c];
      if (v > bestScore) {
        bestScore = v;
        best = c;
      }
    }
    if (best !== 0 && best !== prev && best < chars.length) {
      text += chars[best];
      conf += bestScore;
      count++;
    }
    prev = best;
  }
  return { text, confidence: count ? conf / count : 0 };
}

/** Each pack ships one character list; index 0 is the CTC blank and the last class is a space. */
export const charList = (dict: string) => ["", ...dict.split(/\r?\n/).filter((_, i, all) => i < all.length - 1 || all[i] !== ""), " "];

/** BGR planes, scaled to 0..1 then normalised, as PaddleOCR expects. */
export function chw(rgba: Uint8ClampedArray, n: number, mean: number[], std: number[]) {
  const out = new Float32Array(3 * n);
  for (let i = 0; i < n; i++) {
    out[i] = (rgba[i * 4 + 2] / 255 - mean[0]) / std[0];
    out[n + i] = (rgba[i * 4 + 1] / 255 - mean[1]) / std[1];
    out[2 * n + i] = (rgba[i * 4] / 255 - mean[2]) / std[2];
  }
  return out;
}
