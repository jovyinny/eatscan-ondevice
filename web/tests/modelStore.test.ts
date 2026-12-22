import { describe, expect, it } from "vitest";
import type { ModelPack } from "@/lib/catalog";
import { DownloadException, ModelStore, type CacheLike } from "@/lib/modelStore";

const sha = async (text: string) =>
  Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");

function memoryCache(): CacheLike & { keys: () => string[] } {
  const map = new Map<string, Response>();
  return {
    keys: () => [...map.keys()],
    match: async (url) => map.get(url)?.clone(),
    put: async (url, res) => void map.set(url, res),
    delete: async (url) => map.delete(url),
  };
}

const fakeFetch = (files: Record<string, string>) =>
  (async (url: string) =>
    url in files ? new Response(files[url]) : Promise.reject(new TypeError("offline"))) as unknown as typeof fetch;

async function pack(entries: Record<string, string>, override: Partial<Record<string, string>> = {}): Promise<ModelPack> {
  const files = await Promise.all(
    Object.entries(entries).map(async ([url, body]) => ({
      name: url,
      url,
      sha256: override[url] ?? (await sha(body)),
      size: body.length,
    })),
  );
  return { id: "p", name: "P", summary: "", license: "MIT", kind: "TEXT", family: "p", tier: "SMALL", perk: "", tasks: ["EXPIRY"], files };
}

describe("ModelStore", () => {
  it("downloads, verifies and deletes", async () => {
    const body = { "https://x/a": "hello", "https://x/b": "world!" };
    const cache = memoryCache();
    const store = new ModelStore(async () => cache, fakeFetch(body));
    const p = await pack(body);
    const progress: number[] = [];

    await store.download(p, (f) => progress.push(f));

    expect(await store.isInstalled(p)).toBe(true);
    expect(progress.at(-1)).toBe(1);
    expect(progress.every((v, i) => i === 0 || v >= progress[i - 1])).toBe(true);
    await store.delete(p);
    expect(await store.isInstalled(p)).toBe(false);
  });

  it("rejects a checksum mismatch and stores nothing", async () => {
    const body = { "https://x/a": "hello" };
    const cache = memoryCache();
    const store = new ModelStore(async () => cache, fakeFetch(body));
    const p = await pack(body, { "https://x/a": "0".repeat(64) });

    await expect(store.download(p, () => {})).rejects.toEqual(new DownloadException("CHECK_FAILED"));
    expect(cache.keys()).toEqual([]);
  });

  it("reports a network error when the file is unreachable", async () => {
    const store = new ModelStore(async () => memoryCache(), fakeFetch({}));
    const p = await pack({ "https://x/missing": "x" });
    await expect(store.download(p, () => {})).rejects.toMatchObject({ code: "NETWORK" });
  });
});
