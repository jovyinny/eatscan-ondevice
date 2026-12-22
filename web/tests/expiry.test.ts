import { describe, expect, it } from "vitest";
import cases from "@models/rules/expiry_cases.json";
import { readExpiry } from "@/lib/expiry";

/** The same cases the Android tests run, from models/rules/expiry_cases.json. */
describe("expiry rules", () => {
  for (const c of cases) {
    it(c.name, () => {
      const r = readExpiry(c.lines, c.today);
      expect(r.expiry).toBe(c.expiry);
      expect(r.made).toBe(c.made);
      expect(r.status).toBe(c.status);
      expect(r.daysLeft).toBe(c.daysLeft);
      expect(r.agree).toBe(c.agree);
    });
  }

  it("marks point at the dates in each line", () => {
    const r = readExpiry(["BEST BEFORE", "12 MAR 2027", "LOT 2318 EXP 12/03/27"], "2026-12-22");
    expect([...r.marks].sort((a, b) => a.line - b.line)).toEqual([
      { line: 1, start: 0, end: 11, kind: "EXPIRY" },
      { line: 2, start: 13, end: 21, kind: "EXPIRY" },
    ]);
  });
});
