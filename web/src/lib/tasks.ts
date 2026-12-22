import expiryArt from "@design/svg/ill_expiry.svg";
import ingredientsArt from "@design/svg/ill_ingredients.svg";
import nutritionArt from "@design/svg/ill_nutrition.svg";
import storageArt from "@design/svg/ill_storage.svg";
import waterArt from "@design/svg/ill_water.svg";
import type { TaskId } from "./catalog";
import type { IconName } from "../components/Icon";

export interface ScanTask {
  id: TaskId;
  title: string;
  oneLiner: string;
  icon: IconName;
  illustration: string;
}

export const TASKS: ScanTask[] = [
  { id: "EXPIRY", title: "Expiry date", oneLiner: "Best before, use by", icon: "event", illustration: expiryArt },
  { id: "INGREDIENTS", title: "Ingredients", oneLiner: "Allergens", icon: "receipt", illustration: ingredientsArt },
  { id: "NUTRITION", title: "Nutrition", oneLiner: "Meal estimate", icon: "restaurant", illustration: nutritionArt },
  { id: "STORAGE", title: "Storage", oneLiner: "Keep it fresh", icon: "kitchen", illustration: storageArt },
  { id: "WATER", title: "Water", oneLiner: "pH, minerals", icon: "water", illustration: waterArt },
];

export const taskById = (id: string) => TASKS.find((t) => t.id === id);
