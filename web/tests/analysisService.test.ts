import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("analysis API client", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv("VITE_API_BASE_URL", "https://api.example.test/api/v1/");
    vi.stubEnv("VITE_API_KEY", "test-client-key");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it.each([
    ["expiry", (service: typeof import("../services/analysisService")) =>
      service.analyzeExpiryImage("image-data")],
    ["water", (service: typeof import("../services/analysisService")) =>
      service.analyzeWaterLabel("image-data")],
    ["storage", (service: typeof import("../services/analysisService")) =>
      service.analyzeStorageImage("image-data")],
    ["ingredients", (service: typeof import("../services/analysisService")) =>
      service.analyzeIngredientLabel("image-data", ["vegan"])],
    ["nutrition", (service: typeof import("../services/analysisService")) =>
      service.analyzeNutritionImage("image-data")],
  ])("posts %s analysis to the configured backend", async (endpoint, analyze) => {
    const service = await import("../services/analysisService");

    await analyze(service);

    expect(fetch).toHaveBeenCalledWith(
      `https://api.example.test/api/v1/${endpoint}/analyze`,
      expect.objectContaining({
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": "test-client-key",
        },
      }),
    );
  });

  it("surfaces API errors from the backend", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ detail: "Invalid API key" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );
    const service = await import("../services/analysisService");

    await expect(service.analyzeExpiryImage("image-data")).rejects.toThrow(
      "Invalid API key",
    );
  });

  it("fails clearly when no caller API key is configured", async () => {
    vi.stubEnv("VITE_API_KEY", "");
    const service = await import("../services/analysisService");

    await expect(service.analyzeExpiryImage("image-data")).rejects.toThrow(
      "VITE_API_KEY is not configured",
    );
    expect(fetch).not.toHaveBeenCalled();
  });
});
