import rulesJson from "@models/rules/foods.json";

/** From models/rules/foods.json: which detector classes are food, with a typical portion and how to keep it. */
export type FoodRules = typeof rulesJson;
export type Food = FoodRules["foods"][number];
export const foodRules: FoodRules = rulesJson;

/** One box from the food finder, in photo pixels: left, top, right, bottom. */
export interface Detection {
  cls: number;
  score: number;
  box: [number, number, number, number];
}

export interface FoodResult {
  items: { food: Food; count: number }[];
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  status: "ESTIMATE" | "NOT_FOUND";
}

/** Counts the foods found and adds up a typical portion of each; an estimate, never a measurement. */
export function readFoods(found: Pick<Detection, "cls" | "score">[], rules: FoodRules = rulesJson): FoodResult {
  const counts = new Map<number, number>();
  for (const d of found) if (d.score >= rules.minScore) counts.set(d.cls, (counts.get(d.cls) ?? 0) + 1);
  const items = rules.foods.filter((f) => counts.has(f.cls)).map((food) => ({ food, count: counts.get(food.cls)! }));
  const sum = (k: "kcal" | "protein" | "carbs" | "fat") => items.reduce((t, i) => t + i.food[k] * i.count, 0);
  return { items, kcal: sum("kcal"), protein: sum("protein"), carbs: sum("carbs"), fat: sum("fat"), status: items.length ? "ESTIMATE" : "NOT_FOUND" };
}

function overlap(a: Detection["box"], b: Detection["box"]) {
  const w = Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0]));
  const h = Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  const inter = w * h;
  const union = (a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - inter;
  return union <= 0 ? 0 : inter / union;
}

/**
 * Cleans raw boxes: one name per item (the surest wins when boxes of different foods mostly overlap),
 * and no box that covers most of the photo unless it is the only food found.
 */
export function cleanFoods(found: Detection[], photoW: number, photoH: number, rules: FoodRules = rulesJson): Detection[] {
  const known = new Set(rules.foods.map((f) => f.cls));
  const kept: Detection[] = [];
  for (const d of found.filter((x) => known.has(x.cls) && x.score >= rules.minScore).sort((a, b) => b.score - a.score)) {
    if (!kept.some((k) => overlap(k.box, d.box) > rules.crossIou)) kept.push(d);
  }
  const small = kept.filter((d) => (d.box[2] - d.box[0]) * (d.box[3] - d.box[1]) <= rules.maxArea * photoW * photoH);
  return small.length ? small : kept;
}

/** Keeps the strongest box among same-class boxes that overlap more than `iou`. */
export function nonMaxSuppress(found: Detection[], iou: number): Detection[] {
  const kept: Detection[] = [];
  for (const d of [...found].sort((a, b) => b.score - a.score)) {
    if (!kept.some((k) => k.cls === d.cls && overlap(k.box, d.box) > iou)) kept.push(d);
  }
  return kept;
}

/** Where the photo sits in the square model input: scale and grey padding on each side. */
export function letterbox(w: number, h: number, size = 640) {
  const r = size / Math.max(w, h);
  const nw = Math.round(w * r);
  const nh = Math.round(h * r);
  return { r, nw, nh, px: Math.floor((size - nw) / 2), py: Math.floor((size - nh) / 2) };
}

/** Turns YOLO output [4 + classes, anchors] into boxes in photo pixels. */
export function decodeYolo(data: Float32Array, rows: number, anchors: number, photoW: number, photoH: number, minScore: number, iou: number) {
  const { r, px, py } = letterbox(photoW, photoH);
  const clamp = (v: number, max: number) => Math.max(0, Math.min(max, Math.round(v)));
  const found: Detection[] = [];
  for (let a = 0; a < anchors; a++) {
    let best = -1;
    let score = minScore;
    for (let c = 4; c < rows; c++) {
      const s = data[c * anchors + a];
      if (s > score) {
        score = s;
        best = c - 4;
      }
    }
    if (best < 0) continue;
    const cx = data[a], cy = data[anchors + a], bw = data[2 * anchors + a], bh = data[3 * anchors + a];
    const x = (v: number) => clamp((v - px) / r, photoW);
    const y = (v: number) => clamp((v - py) / r, photoH);
    found.push({ cls: best, score, box: [x(cx - bw / 2), y(cy - bh / 2), x(cx + bw / 2), y(cy + bh / 2)] });
  }
  return nonMaxSuppress(found, iou);
}

const f32 = new Float32Array(1);
const u32 = new Uint32Array(f32.buffer);

/** Float to IEEE half, rounding to nearest; the food packs take half floats. */
export function toHalf(v: number): number {
  f32[0] = v;
  const x = u32[0];
  const sign = (x >>> 16) & 0x8000;
  const exp = ((x >>> 23) & 0xff) - 127 + 15;
  const mant = x & 0x7fffff;
  if (exp <= 0) return exp < -10 ? sign : sign | ((mant | 0x800000) >> (1 - exp + 13));
  if (exp >= 31) return sign | 0x7c00;
  // Added, not or-ed, so a rounding carry moves into the exponent.
  return sign | ((exp << 10) + ((mant + 0x1000) >> 13));
}

/** IEEE half back to float. */
export function fromHalf(h: number): number {
  const sign = h & 0x8000 ? -1 : 1;
  const exp = (h >> 10) & 0x1f;
  const mant = h & 0x3ff;
  if (exp === 0) return sign * 2 ** -14 * (mant / 1024);
  if (exp === 31) return mant ? NaN : sign * Infinity;
  return sign * 2 ** (exp - 15) * (1 + mant / 1024);
}
