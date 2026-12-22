import rulesJson from "@models/rules/quality.json";

/** Thresholds shared with the Android app, from models/rules/quality.json. */
export type QualityRules = typeof rulesJson;
export const qualityRules: QualityRules = rulesJson;

/** What we improve before reading. */
export type Fix = "LIGHT" | "GLARE" | "SHARPEN";
/** What we cannot recover, so we ask for a retake. */
export type Problem = "TOO_DARK" | "GLARE" | "BLURRY";

/** Brightness, 1st and 99th percentile, glare share, and blur score normalised by contrast. */
export interface Stats {
  mean: number;
  low: number;
  high: number;
  glare: number;
  sharpness: number;
}

export interface Quality {
  stats: Stats;
  fixes: Fix[];
  retake: Problem | null;
}

export function measure(luma: ArrayLike<number>, width: number, height: number, rules = qualityRules): Stats {
  const hist = new Array<number>(256).fill(0);
  let sum = 0;
  for (let i = 0; i < luma.length; i++) {
    hist[luma[i]]++;
    sum += luma[i];
  }
  const low = percentile(hist, luma.length, 0.01);
  const high = percentile(hist, luma.length, 0.99);
  let bright = 0;
  for (let v = rules.glareLevel; v < 256; v++) bright += hist[v];
  const range = Math.max(high - low, 1);
  const sharpness = laplacianVariance(luma, width, height) * (255 / range) ** 2;
  return { mean: sum / luma.length, low, high, glare: bright / luma.length, sharpness };
}

/** Decides what to fix, and asks for a retake only when the photo cannot be recovered. Same steps as Android. */
export function assess(stats: Stats, rules = qualityRules): Quality {
  const dark = stats.mean < rules.fixLightBelowMean;
  const retake: Problem | null =
    dark && stats.high - stats.low < rules.retakeDarkBelowRange ? "TOO_DARK"
    : stats.glare > rules.retakeGlareAbove ? "GLARE"
    : stats.sharpness < rules.retakeBlurBelow ? "BLURRY"
    : null;
  const fixes: Fix[] = [];
  if (dark) fixes.push("LIGHT");
  if (stats.glare > rules.reduceGlareAbove) fixes.push("GLARE");
  if (stats.sharpness < rules.sharpenBelow) fixes.push("SHARPEN");
  return { stats, fixes, retake };
}

export const checkQuality = (luma: ArrayLike<number>, width: number, height: number, rules = qualityRules) =>
  assess(measure(luma, width, height, rules), rules);

/** Gamma that moves a mean brightness to mid-grey. */
export const gammaFor = (mean: number) => Math.log(0.5) / Math.log(Math.min(0.99, Math.max(0.01, mean / 255)));

/** One lookup table per pixel value: contrast stretch and gamma for light, highlight roll-off for glare. */
export function toneTable(stats: Stats, fixes: Fix[]): number[] {
  const table = Array.from({ length: 256 }, (_, v) => v);
  if (fixes.includes("LIGHT")) {
    const range = Math.max(stats.high - stats.low, 1);
    const stretchedMean = Math.min(254, Math.max(1, ((stats.mean - stats.low) / range) * 255));
    const gamma = gammaFor(stretchedMean);
    for (let v = 0; v < 256; v++) {
      const s = Math.min(1, Math.max(0, (v - stats.low) / range));
      table[v] = Math.trunc(255 * s ** gamma);
    }
  }
  if (fixes.includes("GLARE")) {
    for (let v = 0; v < 256; v++) if (table[v] > 200) table[v] = 200 + Math.trunc((table[v] - 200) / 2);
  }
  return table;
}

/** Unsharp mask on one channel: value plus the difference from its 3x3 box blur. */
export function sharpen(channel: ArrayLike<number>, width: number, height: number, amount = 1): Uint8ClampedArray {
  const out = Uint8ClampedArray.from(channel);
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;
      let sum = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) sum += channel[i + dy * width + dx];
      out[i] = Math.trunc(channel[i] + amount * (channel[i] - sum / 9));
    }
  }
  return out;
}

function percentile(hist: number[], total: number, q: number) {
  const target = total * q;
  let seen = 0;
  for (let v = 0; v < 256; v++) {
    seen += hist[v];
    if (seen >= target) return v;
  }
  return 255;
}

function laplacianVariance(p: ArrayLike<number>, w: number, h: number) {
  if (w < 3 || h < 3) return 0;
  let sum = 0;
  let sumSq = 0;
  let n = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const v = p[i - w] + p[i + w] + p[i - 1] + p[i + 1] - 4 * p[i];
      sum += v;
      sumSq += v * v;
      n++;
    }
  }
  const m = sum / n;
  return sumSq / n - m * m;
}

export interface CheckedPhoto {
  url: string;
  quality: Quality;
}

/** Decodes a picked file, checks it, and improves it where it can. */
export async function checkPhoto(file: Blob, rules = qualityRules): Promise<CheckedPhoto> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

  const small = document.createElement("canvas");
  small.width = rules.analyzeSide;
  small.height = Math.round((rules.analyzeSide * canvas.height) / canvas.width);
  const sctx = small.getContext("2d", { willReadFrequently: true })!;
  sctx.drawImage(canvas, 0, 0, small.width, small.height);
  const px = sctx.getImageData(0, 0, small.width, small.height).data;
  const luma = new Uint8ClampedArray(small.width * small.height);
  for (let i = 0; i < luma.length; i++) {
    luma[i] = Math.trunc((px[i * 4] * 299 + px[i * 4 + 1] * 587 + px[i * 4 + 2] * 114) / 1000);
  }
  const quality = checkQuality(luma, small.width, small.height, rules);
  if (!quality.retake && quality.fixes.length) improve(ctx, canvas.width, canvas.height, quality);
  const blob = await new Promise<Blob>((r) => canvas.toBlob((b) => r(b!), "image/jpeg", 0.9));
  return { url: URL.createObjectURL(blob), quality };
}

/** Applies the planned fixes on the full photo: tone table first, then sharpening. */
function improve(ctx: CanvasRenderingContext2D, w: number, h: number, quality: Quality) {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const table = toneTable(quality.stats, quality.fixes);
  const n = w * h;
  // Tone-map brightness only and scale RGB by the same factor, so colours keep their hue.
  let ch = [0, 1, 2].map(() => new Uint8ClampedArray(n));
  for (let i = 0; i < n; i++) {
    const l = Math.trunc((d[i * 4] * 299 + d[i * 4 + 1] * 587 + d[i * 4 + 2] * 114) / 1000);
    const k = table[l] / Math.max(l, 1);
    for (let c = 0; c < 3; c++) ch[c][i] = d[i * 4 + c] * k;
  }
  if (quality.fixes.includes("SHARPEN")) ch = ch.map((a) => sharpen(a, w, h));
  for (let i = 0; i < n; i++) {
    d[i * 4] = ch[0][i];
    d[i * 4 + 1] = ch[1][i];
    d[i * 4 + 2] = ch[2][i];
  }
  ctx.putImageData(img, 0, 0);
}
