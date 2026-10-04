export enum AppView {
  HOME = "HOME",
  EXPIRY = "EXPIRY",
  WATER = "WATER",
  STORAGE = "STORAGE",
  INGREDIENTS = "INGREDIENTS",
  NUTRITION = "NUTRITION",
  ABOUT = "ABOUT",
}

export interface ExpiryAnalysis {
  found: boolean;
  text_content_detected: string | null; // All text found in the image relevant to dates
  date_text: string | null;
  expiry_date: string | null;
  manufacture_date: string | null;
  is_expired: boolean | null;
  days_remaining: number | null;
  confidence: "high" | "medium" | "low";
  summary: string;
  bounding_box: number[] | null; // [ymin, xmin, ymax, xmax] normalized 0-1000
}

export interface Engridient {
  name: string;
  value: number;
  unit: string; // mg/L
  extra: string | null;
}

export interface Composition {
  engridients: Engridient[];
}

export interface WaterAnalysis {
  composition: Composition;
  ingredients_detected: string[]; // Kept for easy display access, derived from composition
  claimed_ph: number | null; // Derived from AI extraction
  claimed_ph_source: string | null; // The exact text found for the claim
  computed_ph: number; // The value we compute based on ingredients
  is_claim_accurate: boolean; // Computed comparison
  risk_factors: string[];
  scientific_explanation: string;
  bounding_box: number[] | null; // [ymin, xmin, ymax, xmax] normalized 0-1000
}

export interface StorageItem {
  name: string;
  location: "fridge" | "freezer" | "pantry" | "counter";
  duration: string; // e.g. "2 weeks"
  tip: string; // e.g. "Keep away from onions"
  icon: string | null;
  bounding_box: number[] | null; // [ymin, xmin, ymax, xmax] normalized 0-1000
}

export interface StorageAnalysis {
  items: StorageItem[];
}

export interface IngredientIssue {
  ingredient: string;
  reason: string; // e.g. "Derived from milk", "Hidden sugar"
  severity: "high" | "medium" | "low";
}

export interface IngredientAnalysis {
  status: "safe" | "caution" | "unsafe";
  verdict_title: string;
  verdict_description: string;
  additives_count: number;
  ultra_processed: boolean;
  flagged_ingredients: IngredientIssue[];
  positive_highlights: string[];
}

export interface NutritionItem {
  name: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  portion: string; // e.g. "1 medium apple", "200g steak"
  confidence: "high" | "medium" | "low";
  category:
    | "vegetable"
    | "fruit"
    | "protein_lean"
    | "protein_fatty"
    | "carb_refined"
    | "carb_complex"
    | "dairy"
    | "fat_oil"
    | "sweet"
    | "beverage"
    | "other";
  qualities: string[]; // e.g. ["processed", "fried", "whole_grain", "added_sugar"]
}

export interface NutritionAnalysis {
  items: NutritionItem[];
  total_calories: number;
  total_protein: number;
  total_carbs: number;
  total_fat: number;
  health_score: number; // 1-10
  insight: string; // Quick health tip based on the meal
}

export type AnalysisStatus = "idle" | "analyzing" | "success" | "error";
