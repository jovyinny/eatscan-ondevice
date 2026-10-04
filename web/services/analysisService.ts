import type {
  ExpiryAnalysis,
  IngredientAnalysis,
  NutritionAnalysis,
  StorageAnalysis,
  WaterAnalysis,
} from "../types";

const apiBaseUrl = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1"
).replace(/\/+$/, "");
const apiKey = import.meta.env.VITE_API_KEY?.trim();

const postAnalysis = async <T>(
  endpoint: string,
  body: Record<string, unknown>,
): Promise<T> => {
  if (!apiKey) {
    throw new Error(
      "VITE_API_KEY is not configured. Copy .env.example to .env.local and set it.",
    );
  }

  const response = await fetch(`${apiBaseUrl}/${endpoint}/analyze`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
    },
    body: JSON.stringify(body),
  });
  const result: unknown = await response.json();

  if (!response.ok) {
    const detail =
      typeof result === "object" &&
      result !== null &&
      "detail" in result &&
      typeof result.detail === "string"
        ? result.detail
        : `Request failed (${response.status})`;
    throw new Error(detail);
  }

  return result as T;
};

export const formatDuration = (totalDays: number): string => {
  const absDays = Math.abs(totalDays);
  if (absDays === 0) return "0 days";

  const years = Math.floor(absDays / 365);
  const remainderYear = absDays % 365;
  const months = Math.floor(remainderYear / 30);
  const days = remainderYear % 30;

  const parts: string[] = [];
  if (years > 0) parts.push(`${years} year${years !== 1 ? "s" : ""}`);
  if (months > 0) parts.push(`${months} month${months !== 1 ? "s" : ""}`);
  if (days > 0) parts.push(`${days} day${days !== 1 ? "s" : ""}`);

  if (parts.length === 1) return parts[0];
  const last = parts.pop();
  return `${parts.join(", ")} and ${last}`;
};

export const analyzeExpiryImage = (image: string): Promise<ExpiryAnalysis> =>
  postAnalysis("expiry", { image });

export const analyzeWaterLabel = (image: string): Promise<WaterAnalysis> =>
  postAnalysis("water", { image });

export const analyzeStorageImage = (image: string): Promise<StorageAnalysis> =>
  postAnalysis("storage", { image });

export const analyzeIngredientLabel = (
  image: string,
  preferences: string[],
): Promise<IngredientAnalysis> =>
  postAnalysis("ingredients", { image, preferences });

export const analyzeNutritionImage = (
  image: string,
): Promise<NutritionAnalysis> => postAnalysis("nutrition", { image });
