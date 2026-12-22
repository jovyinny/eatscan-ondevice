import { useSyncExternalStore } from "react";
import type { Tier } from "./catalog";

const KEY = "eatscan.tiers";
const listeners = new Set<() => void>();

function load(): Partial<Record<string, Tier>> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}");
  } catch {
    return {};
  }
}

let chosen = load();

/** Remember which size of a model family the tasks should use. */
export function choose(family: string, tier: Tier) {
  chosen = { ...chosen, [family]: tier };
  localStorage.setItem(KEY, JSON.stringify(chosen));
  listeners.forEach((l) => l());
}

export function useTiers() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => chosen,
  );
}
