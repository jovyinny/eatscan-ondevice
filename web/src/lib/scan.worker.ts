/// <reference lib="webworker" />
import * as ort from "onnxruntime-web";
import wasmUrl from "@ort-dist/ort-wasm-simd-threaded.wasm?url";
import { BOX_DEFAULTS, boxesFrom, charList, chw, ctcDecode, type TextLine } from "./textReader";

ort.env.wasm.wasmPaths = { wasm: wasmUrl };
ort.env.wasm.numThreads = 1;

export interface ScanRequest {
  id: number;
  files: { name: string; url: string }[];
  photo: ImageBitmap;
}
export type ScanReply = { id: number; lines: TextLine[] } | { id: number; error: string };

interface Reader {
  key: string;
  det: ort.InferenceSession;
  rec: ort.InferenceSession;
  chars: string[];
}
let reader: Reader | null = null;

/** Opens a pack's sessions from the model cache, reusing them while the same pack is in use. */
async function open(files: ScanRequest["files"]): Promise<Reader> {
  const key = files.map((f) => f.url).join("|");
  if (reader?.key === key) return reader;
  const cache = await caches.open("eatscan-models");
  const bytes = async (name: string) => {
    const f = files.find((x) => x.name === name || (name === ".txt" && x.name.endsWith(".txt")))!;
    const hit = await cache.match(f.url);
    if (!hit) throw new Error("MODEL_MISSING");
    return hit;
  };
  const [det, rec, dict] = await Promise.all([
    bytes("det.onnx").then((r) => r.arrayBuffer()).then((b) => ort.InferenceSession.create(new Uint8Array(b))),
    bytes("rec.onnx").then((r) => r.arrayBuffer()).then((b) => ort.InferenceSession.create(new Uint8Array(b))),
    bytes(".txt").then((r) => r.text()),
  ]);
  await reader?.det.release();
  await reader?.rec.release();
  reader = { key, det, rec, chars: charList(dict) };
  return reader;
}

function pixels(src: ImageBitmap, sx: number, sy: number, sw: number, sh: number, w: number, h: number) {
  const canvas = new OffscreenCanvas(w, h);
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(src, sx, sy, sw, sh, 0, 0, w, h);
  return ctx.getImageData(0, 0, w, h).data;
}

async function read(r: Reader, photo: ImageBitmap): Promise<TextLine[]> {
  const s = Math.min(1, 960 / Math.max(photo.width, photo.height));
  const rw = Math.max(32, Math.round((photo.width * s) / 32) * 32);
  const rh = Math.max(32, Math.round((photo.height * s) / 32) * 32);
  const input = chw(pixels(photo, 0, 0, photo.width, photo.height, rw, rh), rw * rh, [0.485, 0.456, 0.406], [0.229, 0.224, 0.225]);
  const out = await r.det.run({ x: new ort.Tensor("float32", input, [1, 3, rh, rw]) });
  const prob = out[r.det.outputNames[0]].data as Float32Array;
  const lines: TextLine[] = [];
  for (const box of boxesFrom(prob, rw, rh, photo.width, photo.height, BOX_DEFAULTS)) {
    const [x1, y1, x2, y2] = box;
    const w = Math.min(1600, Math.max(16, Math.ceil((48 * (x2 - x1)) / (y2 - y1))));
    const crop = chw(pixels(photo, x1, y1, x2 - x1, y2 - y1, w, 48), w * 48, [0.5, 0.5, 0.5], [0.5, 0.5, 0.5]);
    const res = await r.rec.run({ x: new ort.Tensor("float32", crop, [1, 3, 48, w]) });
    const t = res[r.rec.outputNames[0]];
    const { text, confidence } = ctcDecode(t.data as Float32Array, t.dims[1], t.dims[2], r.chars);
    if (text.trim()) lines.push({ text, confidence, box });
  }
  return lines;
}

self.onmessage = async (e: MessageEvent<ScanRequest>) => {
  const { id, files, photo } = e.data;
  try {
    const lines = await read(await open(files), photo);
    self.postMessage({ id, lines } satisfies ScanReply);
  } catch {
    // Only a code leaves the worker; details stay inside.
    self.postMessage({ id, error: "SCAN_FAILED" } satisfies ScanReply);
  } finally {
    photo.close();
  }
};
