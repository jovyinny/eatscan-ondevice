import { describe, expect, it } from "vitest";
import { catalog, formatSize, packFor } from "@/lib/catalog";
import { TASKS } from "@/lib/tasks";

describe("catalog", () => {
  it("gives every task a pack with pinned https files", () => {
    for (const task of TASKS) expect(packFor(task.id)).toBeDefined();
    for (const file of catalog.packs.flatMap((p) => p.files)) {
      expect(file.url.startsWith("https://")).toBe(true);
      expect(file.sha256).toMatch(/^[0-9a-f]{64}$/);
    }
  });

  it("formats sizes", () => {
    expect(formatSize(11_390_432)).toBe("11 MB");
    expect(formatSize(190)).toBe("190 B");
  });
});

describe("defaults", () => {
  it("names a pack for every task that supports it", () => {
    for (const task of TASKS) {
      const id = catalog.defaults[task.id];
      expect(catalog.packs.find((p) => p.id === id)?.tasks).toContain(task.id);
    }
  });
});
