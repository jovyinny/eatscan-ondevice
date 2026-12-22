import type { ModelPack } from "./catalog";
import { readExpiry, type ExpiryResult } from "./expiry";
import type { TaskId } from "./catalog";
import type { TextLine } from "./textReader";
import type { ScanReply, ScanRequest } from "./scan.worker";

/** What a finished scan found: the text read, and the task's rule result when it has one. */
export interface ScanOutput {
  lines: TextLine[];
  expiry: ExpiryResult | null;
}

/** Tasks whose reading runs on device today. */
export const reads = (task: TaskId) => task === "EXPIRY" || task === "INGREDIENTS" || task === "WATER";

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

/** Reads the photo with the pack in the worker, then applies the task's rules. */
export async function runScan(task: TaskId, pack: ModelPack, photoUrl: string): Promise<ScanOutput> {
  const photo = await createImageBitmap(await (await fetch(photoUrl)).blob());
  const id = nextId++;
  const reply = await new Promise<ScanReply>((resolve) => {
    waiting.set(id, resolve);
    const req: ScanRequest = { id, files: pack.files.map(({ name, url }) => ({ name, url })), photo };
    scanWorker().postMessage(req, [photo]);
  });
  const lines = "lines" in reply ? reply.lines : [];
  return { lines, expiry: task === "EXPIRY" ? readExpiry(lines.map((l) => l.text), today()) : null };
}
