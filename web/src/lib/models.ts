import { useSyncExternalStore } from "react";
import { catalog, defaultPacks, type ModelPack } from "./catalog";
import { DownloadException, ModelStore, type DownloadError } from "./modelStore";

export type PackState =
  | { kind: "NOT_INSTALLED" }
  | { kind: "DOWNLOADING"; progress: number }
  | { kind: "INSTALLED" }
  | { kind: "FAILED"; error: DownloadError };

type States = Record<string, PackState>;

const store = new ModelStore(() => caches.open("eatscan-models"));
const jobs = new Map<string, AbortController>();
const listeners = new Set<() => void>();
let states: States = Object.fromEntries(catalog.packs.map((p) => [p.id, { kind: "NOT_INSTALLED" } as PackState]));

function set(pack: ModelPack, state: PackState) {
  states = { ...states, [pack.id]: state };
  listeners.forEach((l) => l());
}

/** Defaults download once, on first visit, so a model the user removed stays removed. */
const DEFAULTS_FETCHED = "eatscan.defaultsFetched";

export async function startModels() {
  for (const pack of catalog.packs) {
    if (await store.isInstalled(pack)) set(pack, { kind: "INSTALLED" });
  }
  if (localStorage.getItem(DEFAULTS_FETCHED)) return;
  localStorage.setItem(DEFAULTS_FETCHED, "1");
  defaultPacks()
    .filter((p) => states[p.id].kind === "NOT_INSTALLED")
    .forEach(download);
}

export function download(pack: ModelPack) {
  if (jobs.has(pack.id)) return;
  const job = new AbortController();
  jobs.set(pack.id, job);
  set(pack, { kind: "DOWNLOADING", progress: 0 });
  store
    .download(pack, (progress) => set(pack, { kind: "DOWNLOADING", progress }), job.signal)
    .then(() => set(pack, { kind: "INSTALLED" }))
    .catch((e) => {
      if (job.signal.aborted) return;
      set(pack, { kind: "FAILED", error: e instanceof DownloadException ? e.code : "NETWORK" });
    })
    .finally(() => jobs.delete(pack.id));
}

export async function remove(pack: ModelPack) {
  jobs.get(pack.id)?.abort();
  jobs.delete(pack.id);
  await store.delete(pack);
  set(pack, { kind: "NOT_INSTALLED" });
}

export function useModels() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => states,
  );
}
