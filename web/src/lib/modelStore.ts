import { packSize, type ModelPack } from "./catalog";

export type DownloadError = "NETWORK" | "CHECK_FAILED" | "NO_SPACE";

export class DownloadException extends Error {
  constructor(readonly code: DownloadError) {
    super(code);
  }
}

/** The parts of the Cache Storage API the store needs, so tests can pass an in-memory one. */
export interface CacheLike {
  match(url: string): Promise<Response | undefined>;
  put(url: string, response: Response): Promise<void>;
  delete(url: string): Promise<boolean>;
}

const hex = (buffer: ArrayBuffer) =>
  Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, "0")).join("");

/** Keeps model files in the browser cache; a pack is installed only when every file is there. */
export class ModelStore {
  constructor(
    private readonly cache: () => Promise<CacheLike>,
    private readonly fetcher: typeof fetch = (...args) => fetch(...args),
  ) {}

  async isInstalled(pack: ModelPack) {
    const cache = await this.cache();
    const hits = await Promise.all(pack.files.map((f) => cache.match(f.url)));
    return hits.every(Boolean);
  }

  async delete(pack: ModelPack) {
    const cache = await this.cache();
    await Promise.all(pack.files.map((f) => cache.delete(f.url)));
  }

  async download(pack: ModelPack, onProgress: (fraction: number) => void, signal?: AbortSignal) {
    const cache = await this.cache();
    const total = packSize(pack);
    let done = 0;
    for (const file of pack.files) {
      if (await cache.match(file.url)) {
        done += file.size;
        continue;
      }
      const bytes = await this.fetchBytes(file.url, signal, (n) => {
        done += n;
        onProgress(done / total);
      });
      const digest = hex(await crypto.subtle.digest("SHA-256", bytes));
      if (digest !== file.sha256) throw new DownloadException("CHECK_FAILED");
      signal?.throwIfAborted();
      try {
        await cache.put(file.url, new Response(bytes));
      } catch (e) {
        if (e instanceof DOMException && e.name === "QuotaExceededError") throw new DownloadException("NO_SPACE");
        throw e;
      }
    }
    onProgress(1);
  }

  private async fetchBytes(url: string, signal: AbortSignal | undefined, onChunk: (n: number) => void) {
    let response: Response;
    try {
      response = await this.fetcher(url, { signal });
    } catch (e) {
      if (signal?.aborted) throw e;
      throw new DownloadException("NETWORK");
    }
    if (!response.ok || !response.body) throw new DownloadException("NETWORK");
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        onChunk(value.length);
      }
    } catch (e) {
      if (signal?.aborted) throw e;
      throw new DownloadException("NETWORK");
    }
    const out = new Uint8Array(chunks.reduce((n, c) => n + c.length, 0));
    let offset = 0;
    for (const c of chunks) {
      out.set(c, offset);
      offset += c.length;
    }
    return out.buffer;
  }
}
