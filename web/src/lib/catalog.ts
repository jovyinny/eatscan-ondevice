import raw from "@models/catalog/catalog.json";

export type TaskId = "EXPIRY" | "INGREDIENTS" | "NUTRITION" | "STORAGE" | "WATER";

export interface ModelFile {
  name: string;
  url: string;
  sha256: string;
  size: number;
}

export type PackKind = "TEXT" | "FOOD";

/** Model size: small is fast and the default, medium reads or finds more. */
export type Tier = "SMALL" | "MEDIUM";
export const TIERS: Tier[] = ["SMALL", "MEDIUM"];

export interface ModelPack {
  id: string;
  name: string;
  summary: string;
  license: string;
  kind: PackKind;
  family: string;
  tier: Tier;
  /** What this size gives you, in a few words. */
  perk: string;
  tasks: TaskId[];
  files: ModelFile[];
}

export interface Catalog {
  packs: ModelPack[];
  defaults: Partial<Record<TaskId, string>>;
}

export const catalog = raw as Catalog;

export const packSize = (pack: ModelPack) => pack.files.reduce((sum, f) => sum + f.size, 0);

/** The task's default pack, or any pack that supports it. */
export const packFor = (task: TaskId, from: Catalog = catalog) =>
  from.packs.find((p) => p.id === from.defaults[task]) ?? from.packs.find((p) => p.tasks.includes(task));

/** Families in catalog order, each with its sizes small first. */
export const families = (from: Catalog = catalog) => {
  const byFamily = new Map<string, ModelPack[]>();
  for (const p of from.packs) byFamily.set(p.family, [...(byFamily.get(p.family) ?? []), p]);
  return [...byFamily.values()].map((f) => [...f].sort((a, b) => TIERS.indexOf(a.tier) - TIERS.indexOf(b.tier)));
};

/**
 * The pack a task runs: the chosen size once it is on the device, otherwise any size
 * already on the device, otherwise the chosen one so the task can offer to get it.
 */
export const packForTier = (
  task: TaskId,
  chosen: Partial<Record<string, Tier>>,
  installed: (p: ModelPack) => boolean = () => true,
  from: Catalog = catalog,
) => {
  const base = packFor(task, from);
  if (!base) return undefined;
  const family = from.packs.filter((p) => p.family === base.family);
  const pick = family.find((p) => p.tier === chosen[base.family]) ?? base;
  return installed(pick) ? pick : (family.find(installed) ?? pick);
};

export const defaultPacks = (from: Catalog = catalog) =>
  [...new Set(Object.values(from.defaults))].flatMap((id) => from.packs.filter((p) => p.id === id));

export function formatSize(bytes: number) {
  if (bytes >= 1_000_000) return `${Math.round(bytes / 1_000_000)} MB`;
  if (bytes >= 1_000) return `${Math.round(bytes / 1_000)} KB`;
  return `${bytes} B`;
}
