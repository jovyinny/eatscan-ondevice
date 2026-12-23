import type { ModelPack, TaskId } from "./catalog";
import { readAllergens } from "./allergens";
import { readExpiry, type Mark } from "./expiry";
import { cleanFoods, foodRules, readFoods, type Detection } from "./foods";
import type { TextLine } from "./textReader";
import { readNutrition, rowsOf } from "./nutrition";
import { ingredientsVerdict, expiryVerdict, foodVerdict, waterVerdict, type Verdict } from "./verdict";
import { readWater } from "./water";
import type { ScanReply, ScanRequest } from "./scan.worker";

/** What a finished scan found: read text or food boxes, the spans to light up, and the answer. */
export interface ScanOutput {
  lines: TextLine[];
  found: Detection[];
  marks: Mark[];
  verdict: Verdict;
}

export const NOTHING: Verdict = { tone: "NONE", headline: "Nothing found", detail: "Move closer", rows: [] };

export const findsFood = (task: TaskId) => task === "NUTRITION" || task === "STORAGE";

let worker: Worker | null = null;
let nextId = 0;
const waiting = new Map<number, (r: ScanReply) => void>();

function scanWorker() {
  if (!worker) {
    worker = new Worker(new URL("./scan.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (e: MessageEvent<ScanReply>) => {
      waiting.get(e.data.id)?.(e.data);
      waiting.delete(e.data.id);
    };
  }
  return worker;
}

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** Runs the pack in the worker, then applies the task's rules. */
export async function runScan(task: TaskId, pack: ModelPack, photoUrl: string): Promise<ScanOutput> {
  const photo = await createImageBitmap(await (await fetch(photoUrl)).blob());
  // The bitmap moves to the worker, so keep its size for the box rules.
  const { width, height } = photo;
  const id = nextId++;
  const food = findsFood(task);
  const reply = await new Promise<ScanReply>((resolve) => {
    waiting.set(id, resolve);
    const req: ScanRequest = {
      id,
      kind: food ? "FOOD" : "TEXT",
      files: pack.files.map(({ name, url }) => ({ name, url })),
      photo,
      minScore: foodRules.minScore,
      iou: foodRules.iou,
    };
    scanWorker().postMessage(req, [photo]);
  });
  if ("error" in reply) return { lines: [], found: [], marks: [], verdict: NOTHING };
  if (reply.kind === "FOOD") {
    const found = cleanFoods(reply.found, width, height);
    return { lines: [], found, marks: [], verdict: foodVerdict(readFoods(found), task === "STORAGE") };
  }
  const { lines } = reply;
  const text = lines.map((l) => l.text);
  if (task === "INGREDIENTS") {
    const r = readAllergens(text);
    return { lines, found: [], marks: r.marks, verdict: ingredientsVerdict(r, readNutrition(rowsOf(lines)), lines.length) };
  }
  if (task === "WATER") {
    const r = readWater(text);
    return { lines, found: [], marks: r.marks, verdict: waterVerdict(r) };
  }
  const r = readExpiry(text, today());
  return { lines, found: [], marks: r.marks, verdict: expiryVerdict(r, lines) };
}
