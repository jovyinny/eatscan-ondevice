import { GoogleGenAI, Type, Schema } from "@google/genai";
import {
  ExpiryAnalysis,
  WaterAnalysis,
  Composition,
  Engridient,
  StorageAnalysis,
  StorageItem,
  IngredientAnalysis,
  NutritionAnalysis,
  NutritionItem,
} from "../types";

// Helper to get local date string YYYY-MM-DD
const getCurrentLocalDate = () => {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().split("T")[0];
};

// Helper to format duration into years, months, and days
export const formatDuration = (totalDays: number): string => {
  const absDays = Math.abs(totalDays);
  if (absDays === 0) return "0 days";

  // Approximation: 365 days/year, 30 days/month
  const years = Math.floor(absDays / 365);
  const remainderYear = absDays % 365;
  const months = Math.floor(remainderYear / 30);
  const days = remainderYear % 30;

  const parts: string[] = [];
  if (years > 0) parts.push(`${years} year${years !== 1 ? "s" : ""}`);
  if (months > 0) parts.push(`${months} month${months !== 1 ? "s" : ""}`);
  if (days > 0) parts.push(`${days} day${days !== 1 ? "s" : ""}`);

  if (parts.length === 0) return "0 days";

  if (parts.length === 1) return parts[0];
  const last = parts.pop();
  return `${parts.join(", ")} and ${last}`;
};

// Deterministic Date Calculation
const calculateExpiryMetrics = (targetDateStr: string | null) => {
  if (!targetDateStr) return { is_expired: null, days_remaining: null };

  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Normalize date parts
    const parts = targetDateStr.split("-").map(Number);
    let y, m, d;

    if (parts.length === 3) {
      // YYYY-MM-DD
      [y, m, d] = parts;
    } else if (parts.length === 2) {
      // YYYY-MM (Month/Year only)
      // Logic: If only month is provided for expiry, usually it implies the product is good until the END of that month.
      [y, m] = parts;
      // Get last day of the specific month: day 0 of the next month
      d = new Date(y, m, 0).getDate();
    } else {
      return { is_expired: null, days_remaining: null };
    }

    // Basic validation
    if (!y || !m || !d) return { is_expired: null, days_remaining: null };

    const target = new Date(y, m - 1, d); // Month is 0-indexed in JS Date

    const diffTime = target.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    return {
      is_expired: diffDays < 0,
      days_remaining: diffDays,
    };
  } catch (e) {
    console.error("Date calculation error", e);
    return { is_expired: null, days_remaining: null };
  }
};

// Deterministic Summary Generation (Client-Side)
const generateExpirySummary = (
  found: boolean,
  expiryDate: string | null,
  mfgDate: string | null,
  isExpired: boolean | null,
  daysRemaining: number | null,
): string => {
  if (!found || !expiryDate) {
    return "No clearly visible expiration date was detected. Please ensure the text is legible and try again.";
  }

  const formatDate = (dateStr: string) => {
    try {
      const parts = dateStr.split("-").map(Number);
      if (parts.length === 2) {
        const [y, m] = parts;
        // Format as "Month Year" e.g. "October 2025"
        return new Date(y, m - 1).toLocaleDateString("en-US", {
          year: "numeric",
          month: "long",
        });
      }
      const [y, m, d] = parts;
      return new Date(y, m - 1, d).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  const dateStr = formatDate(expiryDate);
  let summary = "";

  if (isExpired === true && daysRemaining !== null) {
    const duration = formatDuration(daysRemaining);
    summary = `This product expired on ${dateStr}, which was approx ${duration} ago. Do not consume.`;
  } else if (isExpired === false && daysRemaining !== null) {
    const duration = formatDuration(daysRemaining);
    summary = `This product is safe. It expires on ${dateStr}, leaving you with ${duration} to consume it.`;
  } else {
    summary = `The detected expiration date is ${dateStr}.`;
  }

  if (mfgDate) {
    summary += ` It was manufactured on ${formatDate(mfgDate)}.`;
  }

  return summary;
};

// Scientific pH Calculation Algorithm
const calculateWaterPH = (
  composition: Composition,
): { ph: number; reason: string } => {
  let ph = 7.0; // Start at Neutral
  let reasons: string[] = [];

  const ingredients = composition.engridients || [];
  const lowerIngNames = ingredients.map((i) => i.name.toLowerCase());

  // 1. Detection of Water Type / Matrix
  const isCarbonated = lowerIngNames.some(
    (n) =>
      n.includes("sparkling") || n.includes("carbonated") || n.includes("co2"),
  );
  const isDistilledRO = lowerIngNames.some(
    (n) =>
      n.includes("reverse osmosis") ||
      n.includes("distilled") ||
      n.includes("purified"),
  );
  const isIonized = lowerIngNames.some(
    (n) => n.includes("ionized") || n.includes("electrolysis"),
  );

  // 2. Detection of Key Chemical Agents
  const hasCitric = lowerIngNames.some(
    (n) =>
      n.includes("citric") ||
      n.includes("lemon") ||
      n.includes("acid") ||
      n.includes("juice"),
  );
  const hasHydroxide = lowerIngNames.some(
    (n) =>
      n.includes("hydroxide") ||
      n.includes("potassium oh") ||
      n.includes("sodium oh"),
  );
  const bicarb = ingredients.find(
    (i) =>
      i.name.toLowerCase().includes("bicarbonate") ||
      i.name.toLowerCase().includes("hco3"),
  );

  // --- SCIENTIFIC LOGIC FLOW ---

  if (hasCitric) {
    // [PRIORITY 1] Acids: Organic acids (Citric/Ascorbic) drastically lower pH.
    // They override most weak buffers.
    ph = 3.5;
    reasons.push("Citric/Organic acids detected (Strong Acidification).");
    if (isCarbonated) reasons.push("Carbonation adds carbonic acid.");
  } else if (isCarbonated) {
    // [PRIORITY 2] Carbonation: Dissolved CO2 forms Carbonic Acid (H2CO3).
    // Equilibrium pH of saturated carbonated water is ~4.5 - 5.5.
    ph = 5.0;
    reasons.push("Dissolved CO2 forms Carbonic Acid (lowers pH).");

    // Bicarbonates buffer this slightly, but usually cannot overcome CO2 saturation.
    if (bicarb && bicarb.value > 200) {
      ph += 0.8;
      reasons.push(
        `High Bicarbonates (${bicarb.value}mg/L) provide slight buffering.`,
      );
    }
  } else if (hasHydroxide) {
    // [PRIORITY 3] Strong Bases: Artificial Alkaline Water (e.g., Essentia) uses trace Hydroxides (NaOH/KOH).
    // These are strong bases that easily drive pH to 9.5+.
    ph = 9.5;
    reasons.push("Added Hydroxides (Strong Base) drive pH significantly up.");
  } else if (isIonized) {
    // [PRIORITY 4] Ionization: Electrolysis concentrates OH- ions without necessarily adding minerals.
    ph = 9.0;
    reasons.push("Ionization process concentrates OH- ions.");
  } else {
    // [PRIORITY 5] Natural / Still Water Logic

    // Base State
    if (isDistilledRO) {
      // Pure water is "hungry" and absorbs CO2 from air, becoming slightly acidic (pH ~6.0-6.5)
      ph = 6.5;
      reasons.push(
        "Purified/RO water lacks mineral buffers, absorbing atmospheric CO2.",
      );
    } else {
      ph = 7.2; // Natural Spring baseline
      reasons.push("Natural Spring Water baseline.");
    }

    // Bicarbonate Buffer System (The primary driver for natural alkalinity)
    if (bicarb && bicarb.value > 0) {
      // Natural Spring water pH is largely determined by the [HCO3-] / [CO2] ratio.
      // Higher Bicarbonates shift the equilibrium towards basic.
      // 30 mg/L -> Neutral/Slight
      // 100-200 mg/L -> Alkaline (7.8 - 8.2)
      // 300+ mg/L -> High Alkaline (8.2 - 8.8)

      const val = bicarb.value;
      let boost = 0;

      if (val < 50) {
        boost = 0.1;
        reasons.push("Low mineral buffer content.");
      } else if (val < 150) {
        boost = 0.4;
        reasons.push(`Moderate Bicarbonates (${val}mg/L) provide stability.`);
      } else if (val < 300) {
        boost = 0.8; // Reaches ~8.0
        reasons.push(`Significant Bicarbonates (${val}mg/L) raise alkalinity.`);
      } else {
        boost = 1.2; // Reaches ~8.4+
        reasons.push(
          `High Bicarbonate load (${val}mg/L) creates strong buffer.`,
        );
      }

      ph += boost;
    }

    // Sanity check for "Alkaline" label without ingredients
    const labelSaysAlkaline = lowerIngNames.some((n) => n.includes("alkaline"));
    if (labelSaysAlkaline && ph < 8.0) {
      ph = 8.0; // Assume marketing claim implies at least 8.0 via unlisted process
      reasons.push("Label claims 'Alkaline' (likely process-based).");
    }
  }

  // Final Clamp (pH scale boundaries for consumable water)
  ph = Math.min(Math.max(ph, 3.0), 11.0);
  // Round to 1 decimal
  ph = Math.round(ph * 10) / 10;

  return { ph, reason: reasons.join(" ") };
};

// Deterministic Health Score Calculation
const calculateHealthScore = (analysis: NutritionAnalysis): number => {
  let score = 5.0; // Start at Neutral

  // 1. Macro Balance (Calculated from totals)
  const totalCals = analysis.total_calories;
  if (totalCals > 0) {
    const proteinRatio = (analysis.total_protein * 4) / totalCals;
    // High protein is generally good for satiety/health (up to a point)
    if (proteinRatio > 0.3) score += 1.5;
    else if (proteinRatio > 0.2) score += 1.0;
    else if (proteinRatio > 0.1) score += 0.5;
  }

  // 2. Item Quality Analysis
  let vegetableCount = 0;
  let fruitCount = 0;
  let ultraProcessedCount = 0;
  let friedCount = 0;
  let sugarCount = 0;

  analysis.items.forEach((item) => {
    // Positives
    if (item.category === "vegetable") {
      score += 1.0;
      vegetableCount++;
    }
    if (item.category === "fruit") {
      score += 0.5;
      fruitCount++;
    }
    if (item.category === "protein_lean") score += 1.0;
    if (item.category === "carb_complex") score += 0.5;
    if (
      item.category === "fat_oil" &&
      item.name.toLowerCase().match(/avocado|nut|olive/)
    )
      score += 0.5;

    // Negatives (based on category or qualities)
    if (item.category === "sweet" || item.qualities?.includes("added_sugar")) {
      score -= 1.5;
      sugarCount++;
    }
    if (item.category === "carb_refined") score -= 0.5;
    if (
      item.qualities?.includes("fried") ||
      item.qualities?.includes("deep_fried")
    ) {
      score -= 2.0;
      friedCount++;
    }
    if (
      item.qualities?.includes("processed") ||
      item.qualities?.includes("ultra_processed")
    ) {
      score -= 1.0;
      ultraProcessedCount++;
    }
  });

  // 3. Variety Bonus
  if (vegetableCount >= 2) score += 0.5; // Bonus for variety of veggies

  // 4. Penalties for excess
  if (ultraProcessedCount >= 2) score -= 1.0;
  if (sugarCount >= 2) score -= 1.0;

  // Clamp 1-10
  return Math.min(Math.max(Math.round(score * 10) / 10, 1), 10);
};

// AI Schema Definitions
const expiryModelSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    found: { type: Type.BOOLEAN },
    text_content_detected: {
      type: Type.STRING,
      description: "Raw text transcription of any date-like strings seen",
    },
    date_text: { type: Type.STRING },
    expiry_date: {
      type: Type.STRING,
      description: "ISO 8601 YYYY-MM-DD or YYYY-MM",
    },
    manufacture_date: {
      type: Type.STRING,
      description: "ISO 8601 YYYY-MM-DD or YYYY-MM",
    },
    confidence: { type: Type.STRING, enum: ["high", "medium", "low"] },
    bounding_box: { type: Type.ARRAY, items: { type: Type.NUMBER } },
  },
  required: ["found", "confidence"],
};

const waterSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    ph_claim: {
      type: Type.OBJECT,
      properties: {
        present: {
          type: Type.BOOLEAN,
          description:
            "Is there a specific pH value or range mentioned on the label?",
        },
        value_raw: {
          type: Type.STRING,
          description:
            "The extracted numeric value or range string exactly as shown (e.g. '9.5', '9.5+', '8.0-8.5').",
        },
        context: {
          type: Type.STRING,
          description:
            "The exact surrounding text on the label where the pH is mentioned (e.g. 'Alkaline Water pH 9.5+', 'Natural pH 7.4').",
        },
      },
      required: ["present"],
    },
    composition: {
      type: Type.OBJECT,
      properties: {
        engridients: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              value: {
                type: Type.NUMBER,
                description:
                  "Numeric value of amount (e.g., 20, 5.5). Set 0 if not listed.",
              },
              unit: {
                type: Type.STRING,
                description: "Unit of measure (e.g., mg/L, ppm, %)",
              },
              extra: { type: Type.STRING, nullable: true },
            },
            required: ["name", "value", "unit"],
          },
        },
      },
      required: ["engridients"],
    },
    risk_factors: { type: Type.ARRAY, items: { type: Type.STRING } },
    bounding_box: { type: Type.ARRAY, items: { type: Type.NUMBER } },
  },
  required: ["composition", "ph_claim"],
};

const storageSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    items: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: {
            type: Type.STRING,
            description: "Name of the food item (e.g. Avocado, Raw Chicken)",
          },
          location: {
            type: Type.STRING,
            enum: ["fridge", "freezer", "pantry", "counter"],
          },
          duration: {
            type: Type.STRING,
            description: "Estimated fresh duration (e.g. '1 week')",
          },
          tip: {
            type: Type.STRING,
            description: "Specific scientific storage tip to maximize life",
          },
          bounding_box: {
            type: Type.ARRAY,
            items: { type: Type.NUMBER },
            description:
              "The bounding box of the item [ymin, xmin, ymax, xmax] scaled 0-1000.",
          },
        },
        required: ["name", "location", "duration", "tip", "bounding_box"],
      },
    },
  },
  required: ["items"],
};

const ingredientSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    status: { type: Type.STRING, enum: ["safe", "caution", "unsafe"] },
    verdict_title: {
      type: Type.STRING,
      description: "Short verdict, e.g. 'Vegan Safe' or 'Contains Milk'",
    },
    verdict_description: {
      type: Type.STRING,
      description: "Explanation of why this verdict was reached.",
    },
    additives_count: {
      type: Type.NUMBER,
      description: "Count of artificial additives found",
    },
    ultra_processed: {
      type: Type.BOOLEAN,
      description:
        "True if ingredient list suggests ultra-processed food (many additives, chemicals)",
    },
    flagged_ingredients: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          ingredient: { type: Type.STRING },
          reason: {
            type: Type.STRING,
            description:
              "Why is this flagged? e.g. 'Contains lactose', 'Hidden sugar'",
          },
          severity: { type: Type.STRING, enum: ["high", "medium", "low"] },
        },
        required: ["ingredient", "reason", "severity"],
      },
    },
    positive_highlights: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Good stuff found (e.g. 'Whole Grains', 'No added sugar')",
    },
  },
  required: [
    "status",
    "verdict_title",
    "flagged_ingredients",
    "ultra_processed",
  ],
};

const nutritionSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    items: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING, description: "Detected food item name" },
          calories: {
            type: Type.NUMBER,
            description: "Estimated calories for this portion",
          },
          protein_g: {
            type: Type.NUMBER,
            description: "Estimated protein grams",
          },
          carbs_g: { type: Type.NUMBER, description: "Estimated carb grams" },
          fat_g: { type: Type.NUMBER, description: "Estimated fat grams" },
          portion: {
            type: Type.STRING,
            description:
              "Estimated portion size description (e.g. '150g', '1 cup')",
          },
          confidence: { type: Type.STRING, enum: ["high", "medium", "low"] },
          category: {
            type: Type.STRING,
            enum: [
              "vegetable",
              "fruit",
              "protein_lean",
              "protein_fatty",
              "carb_refined",
              "carb_complex",
              "dairy",
              "fat_oil",
              "sweet",
              "beverage",
              "other",
            ],
            description: "Primary nutritional category of this item.",
          },
          qualities: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description:
              "List of attributes: 'processed', 'fried', 'deep_fried', 'whole_grain', 'added_sugar', 'fermented', 'raw'",
          },
        },
        required: [
          "name",
          "calories",
          "protein_g",
          "carbs_g",
          "fat_g",
          "portion",
          "confidence",
          "category",
        ],
      },
    },
    total_calories: { type: Type.NUMBER },
    total_protein: { type: Type.NUMBER },
    total_carbs: { type: Type.NUMBER },
    total_fat: { type: Type.NUMBER },
    // We still ask AI for a baseline score or insight, but we will overwrite the score with our deterministic function.
    health_score: {
      type: Type.NUMBER,
      description: "Initial 1-10 rating estimate.",
    },
    insight: {
      type: Type.STRING,
      description:
        "A short, helpful insight about the meal's nutritional balance.",
    },
  },
  required: [
    "items",
    "total_calories",
    "total_protein",
    "total_carbs",
    "total_fat",
    "health_score",
    "insight",
  ],
};

// --- EMOJI MAPPING ---

const FOOD_EMOJIS: Record<string, string> = {
  // Fruits
  apple: "🍎",
  "green apple": "🍏",
  banana: "🍌",
  orange: "🍊",
  lemon: "🍋",
  lime: "🍋‍🟩",
  avocado: "🥑",
  tomato: "🍅",
  grape: "🍇",
  melon: "🍈",
  watermelon: "🍉",
  pear: "🍐",
  peach: "🍐",
  cherry: "🍒",
  strawberry: "🍓",
  blueberry: "🫐",
  kiwi: "🥝",
  mango: "🥭",
  pineapple: "🍍",
  coconut: "🥥",
  olive: "🫒",

  // Veggies
  potato: "🥔",
  carrot: "🥕",
  onion: "🧅",
  garlic: "🧄",
  cucumber: "🥒",
  lettuce: "🥬",
  broccoli: "🥦",
  spinach: "🍃",
  mushroom: "🍄",
  pepper: "🫑",
  corn: "🌽",
  eggplant: "🍆",
  chili: "🌶️",
  salad: "🥗",

  // Dairy & Eggs
  egg: "🥚",
  milk: "🥛",
  cheese: "🧀",
  butter: "🧈",
  yogurt: "🥣",
  cream: "🥛",

  // Meat & Proteins
  chicken: "🍗",
  poultry: "🍗",
  beef: "🥩",
  steak: "🥩",
  meat: "🥩",
  pork: "🥓",
  bacon: "🥓",
  ham: "🍖",
  fish: "🐟",
  salmon: "🐟",
  tuna: "🐟",
  shrimp: "🍤",
  lobster: "🦞",
  crab: "🦀",
  tofu: "🧊",

  // Pantry / Grains
  bread: "🍞",
  bagel: "🥯",
  croissant: "🥐",
  rice: "🍚",
  pasta: "🍝",
  noodle: "🍜",
  cereal: "🥣",
  oat: "🥣",
  flour: "🥡",
  sugar: "🧂",
  salt: "🧂",
  oil: "🫒",
  vinegar: "🍾",
  sauce: "🥫",
  soup: "🍲",
  chocolate: "🍫",
  honey: "🍯",
  cookie: "🍪",
  cake: "🍰",

  // Drinks
  coffee: "☕",
  tea: "🍵",
  juice: "🧃",
  soda: "🥤",
  beer: "🍺",
  wine: "🍷",
  water: "💧",
};

function getEmojiForFood(name: string): string {
  const lower = name.toLowerCase();

  // 1. Direct match (e.g. "Apple")
  if (FOOD_EMOJIS[lower]) return FOOD_EMOJIS[lower];

  // 2. Contains match (e.g. "Granny Smith Apple" -> "Apple")
  // We sort keys by length descending to match "Green Apple" before "Apple"
  const sortedKeys = Object.keys(FOOD_EMOJIS).sort(
    (a, b) => b.length - a.length,
  );

  for (const key of sortedKeys) {
    // Word boundary check to avoid "Pineapple" matching "Apple" inside it (simple includes is risky but okay for emojis usually)
    if (lower.includes(key)) return FOOD_EMOJIS[key];
  }

  // 3. Category Fallbacks
  if (lower.includes("berry")) return "🫐";
  if (lower.includes("fruit")) return "🍎";
  if (lower.includes("vegetable") || lower.includes("veggie")) return "🥦";
  if (lower.includes("meat")) return "🥩";
  if (lower.includes("sauce") || lower.includes("dressing")) return "🥫";
  if (lower.includes("can") || lower.includes("jar")) return "🥫";

  return "🍱"; // Default box
}

export const analyzeExpiryImage = async (
  base64Image: string,
): Promise<ExpiryAnalysis> => {
  try {
    const currentDate = getCurrentLocalDate();

    const EXPIRY_PROMPT = `
      Analyze this image of a food or beverage product to extract date information.

      CURRENT CALENDAR DATE: ${currentDate}

      **PHASE 1: EXTRACTION & ORIENTATION**
      - **Scan the entire image**: The product might be unaligned, rotated (90°, 180°, 270°), or skewed.
      - Treat the image as a 3D object: dates are often printed on curved surfaces (bottles, cans) or uneven packaging.
      - **Rotated Text**: Read text even if it is vertical or upside down.
      - Transcribe what you see into the 'text_content_detected' field first. Include potential "garbage" text if it looks like a dot-matrix print (e.g., "12 05 25 B1").
      - Handle OCR errors common in dot-matrix: "0CT" -> "OCT", "FEB" -> "FEB", "202S" -> "2025".

      **PHASE 2: IDENTIFICATION**
      - **Expiry/Best Before**: Look for "EXP", "E", "BB", "Best Before", "Use By", "MA".
        - If you see a date without a label that looks like a future date (relative to ${currentDate}), assume it is Expiry.
      - **Manufacture**: Look for "MFG", "PROD", "M", "MAN", "PD".

      **PHASE 3: FORMATTING**
      - Return dates in ISO 8601 format:
        - Full date: YYYY-MM-DD
        - **Month/Year only: YYYY-MM** (Important: If no day is printed, do not invent one. Return just Year and Month).
      - If Year is 2 digits (e.g. 25), assume it is 20xx (e.g. 2025).
      - Examples:
        - "05/26" -> "2026-05"
        - "MAY 2025" -> "2025-05"
        - "30 01 25" -> "2025-01-30"

      **PHASE 4: LOCALIZATION**
      - Return the bounding box [ymin, xmin, ymax, xmax] (0-1000) for the **Expiry/Best Before DATE DIGITS ONLY**.
      - **Precision is key**:
        - If text is rotated/skewed, draw the axis-aligned box that tightly contains all the date characters.
        - Do not include surrounding empty space or the label ("EXP") in the box, just the numeric/text date values.
        - If the date is split across lines, include the bounding box of the entire date group.

      Return JSON satisfying the schema. Do not generate a summary or calculate days.
    `;

    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: {
        parts: [
          { inlineData: { mimeType: "image/jpeg", data: base64Image } },
          { text: EXPIRY_PROMPT },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: expiryModelSchema,
      },
    });

    const text = response.text;
    if (!text) throw new Error("No response from System");

    const rawResult = JSON.parse(text);

    // Post-process: Deterministic Calculation
    const metrics = calculateExpiryMetrics(rawResult.expiry_date);

    // Post-process: Summary Generation
    const summary = generateExpirySummary(
      rawResult.found,
      rawResult.expiry_date,
      rawResult.manufacture_date,
      metrics.is_expired,
      metrics.days_remaining,
    );

    return {
      ...rawResult,
      is_expired: metrics.is_expired,
      days_remaining: metrics.days_remaining,
      summary,
    } as ExpiryAnalysis;
  } catch (error) {
    console.error("Expiry Analysis Error:", error);
    throw error;
  }
};

export const analyzeWaterLabel = async (
  base64Image: string,
): Promise<WaterAnalysis> => {
  try {
    const WATER_PROMPT = `
      Analyze this image of a water bottle label. It may show the FRONT label (marketing) or BACK label (nutrition).

      **GOAL 1: EXTRACT pH CLAIM (High Priority)**
      - Scan the entire label for "pH" values. This is often large marketing text on the front.
      - Look for explicit numbers: "9.5", "8.8", "7.4".
      - Look for marketing text: "Alkaline Water pH 9+", "Natural pH 7.8".
      - Also look for ranges: "6.5 - 7.5".
      - **Action**: Extract the value string into 'ph_claim.value_raw' and the surrounding context text into 'ph_claim.context'.

      **GOAL 2: EXTRACT COMPOSITION**
      - Find the "Typical Analysis", "Nutrition Facts", or "Mineral Content" table on the back.
      - Extract minerals (Calcium, Magnesium, Bicarbonate, Sodium, Potassium, Sulfates, Chlorides, etc.) into 'composition.engridients'.
      - **Name**: The name of the mineral (e.g. "Bicarbonate").
      - **Value**: The numeric amount. If text says "<1", put 0.5. If not listed, use 0.
      - **Unit**: The unit (e.g. "mg/L", "ppm").

      **GOAL 3: WATER TYPE & MODIFIERS (CRITICAL)**
      - You must look for specific keywords in the ingredients list or product description that alter pH significantly:
         1. **"Sparkling" / "Carbonated" / "CO2"**: If found, add as an ingredient named "Carbonated Water" with value 1.
         2. **"Citric Acid" / "Lemon Juice"**: If found, add as "Citric Acid" with value 1.
         3. **"Sodium Hydroxide" / "Potassium Hydroxide"**: If found (common in alkaline water), add as "Hydroxide" with value 1.
         4. **"Distilled" / "Reverse Osmosis"**: If found, add as "Distilled Water" with value 1.

      **GOAL 4: RISKS**
      - Identify any warnings or risk factors.

      Return JSON matching the schema.
    `;

    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: {
        parts: [
          { inlineData: { mimeType: "image/jpeg", data: base64Image } },
          { text: WATER_PROMPT },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: waterSchema,
      },
    });

    const text = response.text;
    if (!text) throw new Error("No response from System");

    const rawResult = JSON.parse(text);

    // Map the new structure to variables
    const composition: Composition = rawResult.composition || {
      engridients: [],
    };

    // Deterministic Calculation
    const { ph: computed_ph, reason } = calculateWaterPH(composition);

    // Parse claimed pH safely with range support from the new ph_claim object
    let claimed_ph_num: number | null = null;
    const phClaim = rawResult.ph_claim;
    let phSourceText = null;

    if (phClaim && phClaim.present && phClaim.value_raw) {
      const rawVal = phClaim.value_raw;
      phSourceText = phClaim.context || rawVal;

      if (rawVal.includes("-")) {
        // Handle ranges like "6.5-7.5" by averaging
        const parts = rawVal
          .split("-")
          .map((p: string) => parseFloat(p.replace(/[^0-9.]/g, "")));
        const validParts = parts.filter((p: number) => !isNaN(p));
        if (validParts.length === 2) {
          claimed_ph_num = (validParts[0] + validParts[1]) / 2;
        } else if (validParts.length === 1) {
          claimed_ph_num = validParts[0];
        }
      } else {
        // Standard parsing for single value, handling "9.5+" or "approx 9"
        const cleanStr = rawVal.replace(/[^0-9.]/g, "");
        const parsed = parseFloat(cleanStr);
        if (!isNaN(parsed)) {
          claimed_ph_num = parsed;
        }
      }
    }

    // Fallback: If not parsed correctly, set to null
    if (typeof claimed_ph_num !== "number" || isNaN(claimed_ph_num))
      claimed_ph_num = null;

    const is_claim_accurate = claimed_ph_num
      ? Math.abs(claimed_ph_num - computed_ph) <= 1.2
      : true;

    // Map ingredients to simple string array for backward compat / easy view
    const ingredients_detected = composition.engridients.map((i: Engridient) =>
      i.value > 0 ? `${i.name} (${i.value} ${i.unit})` : i.name,
    );

    return {
      composition,
      ingredients_detected,
      claimed_ph: claimed_ph_num,
      claimed_ph_source: phSourceText,
      risk_factors: rawResult.risk_factors || [],
      bounding_box: rawResult.bounding_box,
      computed_ph,
      scientific_explanation: reason,
      is_claim_accurate,
    } as WaterAnalysis;
  } catch (error) {
    console.error("Water Analysis Error:", error);
    throw error;
  }
};

export const analyzeStorageImage = async (
  base64Image: string,
): Promise<StorageAnalysis> => {
  try {
    const STORAGE_PROMPT = `
      Analyze this image of food items (produce, dairy, pantry items, etc.).
      Identify specific food items present.
      For each item, determine the best scientific storage method to extend its shelf life and prevent waste.

      Rules:
      1. Location must be one of: 'fridge', 'freezer', 'pantry', 'counter'.
      2. Provide a specific, actionable tip (e.g., "Store away from ethylene gas" or "Keep in water").
      3. Estimate shelf life duration if stored correctly.
      4. Return the bounding box [ymin, xmin, ymax, xmax] (0-1000) for each item so we can highlight it.

      Return JSON matching the schema.
    `;

    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: {
        parts: [
          { inlineData: { mimeType: "image/jpeg", data: base64Image } },
          { text: STORAGE_PROMPT },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: storageSchema,
      },
    });

    const text = response.text;
    if (!text) throw new Error("No response from System");

    const rawData = JSON.parse(text) as StorageAnalysis;

    // Post-process: Add Emojis from Dictionary
    const enhancedItems = rawData.items.map((item) => ({
      ...item,
      icon: getEmojiForFood(item.name),
    }));

    return {
      ...rawData,
      items: enhancedItems,
    };
  } catch (error) {
    console.error("Storage Analysis Error:", error);
    throw error;
  }
};

export const analyzeIngredientLabel = async (
  base64Image: string,
  preferences: string[],
): Promise<IngredientAnalysis> => {
  try {
    const INGREDIENT_PROMPT = `
      Analyze this image of a food ingredient label.

      User Dietary Constraints: ${preferences.length > 0 ? preferences.join(", ") : "None (General Health Check)"}.

      Tasks:
      1. OCR all ingredients.
      2. Identify ANY ingredients that violate the User Dietary Constraints.
         - Be smart: "Whey" = Milk, "Carmine" = Insect (Not Vegan), "Barley" = Gluten.
      3. Identify hidden sugars (HFCS, Dextrose, Maltodextrin) and artificial additives (Colors, Preservatives like BHT, Nitrates).
      4. Determine if the product is "Ultra-Processed" based on the NOVA classification system logic (presence of industrial additives).
      5. Provide a Verdict:
         - 'safe' (No conflicts, clean label)
         - 'caution' (Trace amounts, minor additives, or processed)
         - 'unsafe' (Direct conflict with diet OR highly toxic additives)

      Return JSON matching the schema.
    `;

    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: {
        parts: [
          { inlineData: { mimeType: "image/jpeg", data: base64Image } },
          { text: INGREDIENT_PROMPT },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: ingredientSchema,
      },
    });

    const text = response.text;
    if (!text) throw new Error("No response from System");

    return JSON.parse(text) as IngredientAnalysis;
  } catch (error) {
    console.error("Ingredient Analysis Error:", error);
    throw error;
  }
};

export const analyzeNutritionImage = async (
  base64Image: string,
): Promise<NutritionAnalysis> => {
  try {
    const NUTRITION_PROMPT = `
      Analyze this image of a meal or food item.

      Tasks:
      1. Identify individual food components (e.g. "Grilled Chicken", "Steamed Broccoli", "Brown Rice").
      2. Estimate the portion size of each component based on visual cues.
      3. Estimate the nutritional content (Calories, Protein, Carbs, Fat) for *that specific portion*.
      4. Classify each item into a category (e.g. 'vegetable', 'protein_lean', 'carb_refined', etc.).
      5. Tag each item with quality attributes if applicable (e.g. 'fried', 'processed', 'added_sugar').
      6. Calculate totals for the entire meal.
      7. Provide a brief health insight.

      Return JSON matching the schema.
    `;

    console.log(process.env.API_KEY);

    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: {
        parts: [
          { inlineData: { mimeType: "image/jpeg", data: base64Image } },
          { text: NUTRITION_PROMPT },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: nutritionSchema,
      },
    });

    const text = response.text;
    if (!text) throw new Error("No response from System");

    const rawData = JSON.parse(text) as NutritionAnalysis;

    // Post-process: Calculate Deterministic Score
    const computedScore = calculateHealthScore(rawData);

    return {
      ...rawData,
      health_score: computedScore,
    };
  } catch (error) {
    console.error("Nutrition Analysis Error:", error);
    throw error;
  }
};
