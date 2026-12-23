/// <reference lib="webworker" />
import * as ort from "onnxruntime-web";
import wasmUrl from "@ort-dist/ort-wasm-simd-threaded.wasm?url";
import { decodeYolo, fromHalf, letterbox, toHalf, type Detection } from "./foods";
import { BOX_DEFAULTS, boxesFrom, charList, chw, ctcDecode, type TextLine } from "./textReader";

ort.env.wasm.wasmPaths = { wasm: wasmUrl };
ort.env.wasm.numThreads = 1;

export interface ScanRequest {
  id: number;
  kind: "TEXT" | "FOOD";
  files: { name: string; url: string }[];
  photo: ImageBitmap;
  minScore: number;
  iou: number;
}
export type ScanReply =
  | { id: number; kind: "TEXT"; lines: TextLine[] }
  | { id: number; kind: "FOOD"; found: Detection[] }
  | { id: number; error: string };

interface Reader {
  key: string;
  det: ort.InferenceSession;
  rec: ort.InferenceSession;
  chars: string[];
}
let reader: Reader | null = null;
let finder: { key: string; session: ort.InferenceSession } | null = null;

const keyOf = (files: ScanRequest["files"]) => files.map((f) => f.url).join("|");

/** A pack file from the model cache, matched by name or by ending. */
async function cached(files: ScanRequest["files"], name: string) {
  const f = files.find((x) => x.name === name || x.name.endsWith(name));
  const hit = f && (await (await caches.open("eatscan-models")).match(f.url));
  if (!hit) throw new Error("MODEL_MISSING");
  return hit;
}

/** Opens a pack's sessions from the model cache, reusing them while the same pack is in use. */
async function open(files: ScanRequest["files"]): Promise<Reader> {
  const key = keyOf(files);
  if (reader?.key === key) return reader;
  const bytes = (name: string) => cached(files, name);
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

function pixels(src: ImageBitmap, sx: number, sy: number, sw: number, sh: number, w: number, h: number, turn = false) {
  const canvas = new OffscreenCanvas(w, h);
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  if (turn) {
    // A quarter turn clockwise, so sideways text reads left to right.
    ctx.translate(w, 0);
    ctx.rotate(Math.PI / 2);
    ctx.drawImage(src, sx, sy, sw, sh, 0, 0, h, w);
  } else ctx.drawImage(src, sx, sy, sw, sh, 0, 0, w, h);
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
    // A line much taller than wide is sideways text: turn it, as PaddleOCR does.
    const turn = y2 - y1 >= (x2 - x1) * 1.5;
    const [long, short] = turn ? [y2 - y1, x2 - x1] : [x2 - x1, y2 - y1];
    const w = Math.min(1600, Math.max(16, Math.ceil((48 * long) / short)));
    const crop = chw(pixels(photo, x1, y1, x2 - x1, y2 - y1, w, 48, turn), w * 48, [0.5, 0.5, 0.5], [0.5, 0.5, 0.5]);
    const res = await r.rec.run({ x: new ort.Tensor("float32", crop, [1, 3, 48, w]) });
    const t = res[r.rec.outputNames[0]];
    const { text, confidence } = ctcDecode(t.data as Float32Array, t.dims[1], t.dims[2], r.chars);
    if (text.trim()) lines.push({ text, confidence, box });
  }
  return lines;
}

async function openFinder(files: ScanRequest["files"]) {
  const key = keyOf(files);
  if (finder?.key === key) return finder.session;
  const session = await ort.InferenceSession.create(new Uint8Array(await (await cached(files, ".onnx")).arrayBuffer()));
  await finder?.session.release();
  finder = { key, session };
  return session;
}

type HalfArray = Uint16Array & { readonly brand?: "half" };
const NativeHalf = (globalThis as { Float16Array?: new (v: ArrayLike<number>) => HalfArray }).Float16Array;

/** Half floats as the runtime wants them: the native array where the browser has one, raw bits otherwise. */
const halfArray = (v: Float32Array): HalfArray => (NativeHalf ? new NativeHalf(v) : Uint16Array.from(v, toHalf));

/** Letterboxes the photo to 640, runs YOLO, and returns boxes in photo pixels. */
async function find(session: ort.InferenceSession, photo: ImageBitmap, minScore: number, iou: number): Promise<Detection[]> {
  const size = 640;
  const { nw, nh, px, py } = letterbox(photo.width, photo.height, size);
  const canvas = new OffscreenCanvas(size, size);
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.fillStyle = "rgb(114,114,114)";
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(photo, px, py, nw, nh);
  const rgba = ctx.getImageData(0, 0, size, size).data;
  const plane = size * size;
  const values = new Float32Array(3 * plane);
  for (let i = 0; i < plane; i++) for (let c = 0; c < 3; c++) values[c * plane + i] = rgba[i * 4 + c] / 255;
  const shape = [1, 3, size, size];
  const name = session.inputNames[0];
  const run = async (t: () => ort.Tensor) => (await session.run({ [name]: t() }))[session.outputNames[0]];
  // The food packs take half floats; a full-float pack fails the first run and takes the plain input.
  const out = await run(() => new ort.Tensor("float16", halfArray(values), shape))
    .catch(() => run(() => new ort.Tensor("float32", values, shape)));
  const raw = out.data as ArrayLike<number>;
  const data = raw instanceof Uint16Array ? Float32Array.from(raw, fromHalf) : Float32Array.from(raw);
  return decodeYolo(data, out.dims[1], out.dims[2], photo.width, photo.height, minScore, iou);
}

self.onmessage = async (e: MessageEvent<ScanRequest>) => {
  const { id, kind, files, photo, minScore, iou } = e.data;
  try {
    if (kind === "FOOD") {
      const found = await find(await openFinder(files), photo, minScore, iou);
      self.postMessage({ id, kind, found } satisfies ScanReply);
    } else {
      const lines = await read(await open(files), photo);
      self.postMessage({ id, kind, lines } satisfies ScanReply);
    }
  } catch (err) {
    // Only a code leaves the worker; details stay inside, logged in dev builds only.
    if (import.meta.env.DEV) console.error(err);
    self.postMessage({ id, error: "SCAN_FAILED" } satisfies ScanReply);
  } finally {
    photo.close();
  }
};
