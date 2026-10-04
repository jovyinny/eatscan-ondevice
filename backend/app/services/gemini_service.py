"""
Gemini AI service implementation.
Implements AIServiceProvider using Google's Gemini API.
"""

import json
import google.generativeai as genai
from typing import List
from app.config import settings
from app.services.base import AIServiceProvider
from app.schemas import (
    ExpiryAnalysisResponse,
    WaterAnalysisResponse,
    StorageAnalysisResponse,
    IngredientAnalysisResponse,
    NutritionAnalysisResponse,
    Composition,
    Ingredient,
    StorageItem,
)


class GeminiService(AIServiceProvider):
    """Gemini AI service implementation."""

    def __init__(self):
        if not settings.gemini_api_key.strip():
            raise ValueError("GEMINI_API_KEY is required to use the Gemini provider.")

        genai.configure(api_key=settings.gemini_api_key)
        self.model = genai.GenerativeModel(settings.gemini_model)

    # ========================================================================
    # AI Analysis Methods
    # ========================================================================

    async def analyze_expiry(self, base64_image: str) -> ExpiryAnalysisResponse:
        """Analyze product image for expiry date detection."""
        current_date = self.get_current_local_date()

        prompt = f"""
Analyze this image of a food or beverage product to extract date information.

CURRENT CALENDAR DATE: {current_date}

**PHASE 1: EXTRACTION & ORIENTATION**
- **Scan the entire image**: The product might be unaligned, rotated (90°, 180°, 270°), or skewed.
- Treat the image as a 3D object: dates are often printed on curved surfaces (bottles, cans) or uneven packaging.
- **Rotated Text**: Read text even if it is vertical or upside down.
- Transcribe what you see into the 'text_content_detected' field first.
- Handle OCR errors common in dot-matrix: "0CT" -> "OCT", "202S" -> "2025".

**PHASE 2: IDENTIFICATION**
- **Expiry/Best Before**: Look for "EXP", "E", "BB", "Best Before", "Use By", "MA".
- **Manufacture**: Look for "MFG", "PROD", "M", "MAN", "PD".

**PHASE 3: FORMATTING**
- Return dates in ISO 8601 format:
  - Full date: YYYY-MM-DD
  - Month/Year only: YYYY-MM
- If Year is 2 digits (e.g. 25), assume it is 20xx (e.g. 2025).

**PHASE 4: LOCALIZATION**
- Return the bounding box [ymin, xmin, ymax, xmax] (0-1000) for the expiry date digits only.

Return JSON with: found (boolean), text_content_detected (string), date_text (string), 
expiry_date (string in YYYY-MM-DD or YYYY-MM), manufacture_date (string), 
confidence (high/medium/low), bounding_box (array of 4 numbers).
"""

        try:
            response = self.model.generate_content(
                [{"mime_type": "image/jpeg", "data": base64_image}, prompt],
                generation_config={"response_mime_type": "application/json"},
            )

            raw_result = json.loads(response.text)

            # Post-process: Calculate metrics
            metrics = self.calculate_expiry_metrics(raw_result.get("expiry_date"))

            # Generate summary
            summary = self.generate_expiry_summary(
                raw_result.get("found", False),
                raw_result.get("expiry_date"),
                raw_result.get("manufacture_date"),
                metrics["is_expired"],
                metrics["days_remaining"],
            )

            return ExpiryAnalysisResponse(
                found=raw_result.get("found", False),
                text_content_detected=raw_result.get("text_content_detected"),
                date_text=raw_result.get("date_text"),
                expiry_date=raw_result.get("expiry_date"),
                manufacture_date=raw_result.get("manufacture_date"),
                is_expired=metrics["is_expired"],
                days_remaining=metrics["days_remaining"],
                confidence=raw_result.get("confidence", "low"),
                summary=summary,
                bounding_box=raw_result.get("bounding_box"),
            )
        except Exception as e:
            print(f"Expiry analysis error: {e}")
            raise

    async def analyze_water(self, base64_image: str) -> WaterAnalysisResponse:
        """Analyze water bottle label for composition and pH."""
        prompt = """
Analyze this image of a water bottle label.

**GOAL 1: EXTRACT pH CLAIM**
- Scan for "pH" values: "9.5", "8.8", "7.4", "Alkaline Water pH 9+", etc.
- Extract into ph_claim object with: present (boolean), value_raw (string), context (string).

**GOAL 2: EXTRACT COMPOSITION**
- Find mineral content table (Calcium, Magnesium, Bicarbonate, Sodium, etc.).
- Extract into composition.engridients array with: name, value (number), unit (mg/L or ppm).

**GOAL 3: WATER TYPE & MODIFIERS**
- Look for: "Sparkling"/"Carbonated", "Citric Acid", "Sodium Hydroxide", "Distilled"/"RO".
- Add these as ingredients with value 1 if found.

**GOAL 4: RISKS**
- Identify any warnings or risk factors.

Return JSON with: ph_claim (object), composition (object with engridients array), 
risk_factors (array), bounding_box (array).
"""

        try:
            response = self.model.generate_content(
                [{"mime_type": "image/jpeg", "data": base64_image}, prompt],
                generation_config={"response_mime_type": "application/json"},
            )

            raw_result = json.loads(response.text)

            # Parse composition
            composition_data = raw_result.get("composition", {})
            ingredients_list = composition_data.get("engridients", [])
            composition = Composition(
                engridients=[Ingredient(**ing) for ing in ingredients_list]
            )

            # Calculate pH
            computed_ph, reason = self.calculate_water_ph(composition)

            # Parse claimed pH
            claimed_ph_num = None
            ph_source_text = None
            ph_claim = raw_result.get("ph_claim", {})

            if ph_claim.get("present") and ph_claim.get("value_raw"):
                raw_val = ph_claim["value_raw"]
                ph_source_text = ph_claim.get("context", raw_val)

                if "-" in raw_val:
                    parts = [
                        float(p.replace("+", "").strip())
                        for p in raw_val.split("-")
                        if p.replace(".", "").replace("+", "").strip().isdigit()
                    ]
                    if len(parts) == 2:
                        claimed_ph_num = sum(parts) / 2
                    elif len(parts) == 1:
                        claimed_ph_num = parts[0]
                else:
                    clean_str = "".join(c for c in raw_val if c.isdigit() or c == ".")
                    try:
                        claimed_ph_num = float(clean_str)
                    except Exception:
                        pass

            is_claim_accurate = (
                abs(claimed_ph_num - computed_ph) <= 1.2 if claimed_ph_num else True
            )

            ingredients_detected = [
                f"{i.name} ({i.value} {i.unit})" if i.value > 0 else i.name
                for i in composition.engridients
            ]

            return WaterAnalysisResponse(
                composition=composition,
                ingredients_detected=ingredients_detected,
                claimed_ph=claimed_ph_num,
                claimed_ph_source=ph_source_text,
                computed_ph=computed_ph,
                is_claim_accurate=is_claim_accurate,
                risk_factors=raw_result.get("risk_factors", []),
                scientific_explanation=reason,
                bounding_box=raw_result.get("bounding_box"),
            )
        except Exception as e:
            print(f"Water analysis error: {e}")
            raise

    async def analyze_storage(self, base64_image: str) -> StorageAnalysisResponse:
        """Analyze food items for storage recommendations."""
        prompt = """
Analyze this image of food items (produce, dairy, pantry items, etc.).
Identify specific food items present.
For each item, determine the best scientific storage method to extend its shelf life.

Rules:
1. Location must be one of: 'fridge', 'freezer', 'pantry', 'counter'.
2. Provide a specific, actionable tip.
3. Estimate shelf life duration if stored correctly.
4. Return the bounding box [ymin, xmin, ymax, xmax] (0-1000) for each item.

Return JSON with: items (array of objects with name, location, duration, tip, bounding_box).
"""

        try:
            response = self.model.generate_content(
                [{"mime_type": "image/jpeg", "data": base64_image}, prompt],
                generation_config={"response_mime_type": "application/json"},
            )

            raw_result = json.loads(response.text)

            # Add emojis
            items = []
            for item_data in raw_result.get("items", []):
                item = StorageItem(**item_data)
                item.icon = self.get_emoji_for_food(item.name)
                items.append(item)

            return StorageAnalysisResponse(items=items)
        except Exception as e:
            print(f"Storage analysis error: {e}")
            raise

    async def analyze_ingredients(
        self, base64_image: str, preferences: List[str]
    ) -> IngredientAnalysisResponse:
        """Analyze ingredient label for dietary compliance."""
        prefs_str = (
            ", ".join(preferences) if preferences else "None (General Health Check)"
        )

        prompt = f"""
Analyze this image of a food ingredient label.

User Dietary Constraints: {prefs_str}.

Tasks:
1. OCR all ingredients.
2. Identify ANY ingredients that violate the User Dietary Constraints.
   - Be smart: "Whey" = Milk, "Carmine" = Insect (Not Vegan), "Barley" = Gluten.
3. Identify hidden sugars (HFCS, Dextrose, Maltodextrin) and artificial additives.
4. Determine if the product is "Ultra-Processed" based on NOVA classification.
5. Provide a Verdict: 'safe', 'caution', or 'unsafe'.

Return JSON with: status, verdict_title, verdict_description, additives_count, 
ultra_processed, flagged_ingredients (array), positive_highlights (array).
"""

        try:
            response = self.model.generate_content(
                [{"mime_type": "image/jpeg", "data": base64_image}, prompt],
                generation_config={"response_mime_type": "application/json"},
            )

            raw_result = json.loads(response.text)
            return IngredientAnalysisResponse(**raw_result)
        except Exception as e:
            print(f"Ingredient analysis error: {e}")
            raise

    async def analyze_nutrition(self, base64_image: str) -> NutritionAnalysisResponse:
        """Analyze meal image for nutritional breakdown."""
        prompt = """
Analyze this image of a meal or food item.

Tasks:
1. Identify individual food components.
2. Estimate portion size of each component.
3. Estimate nutritional content (Calories, Protein, Carbs, Fat) for that specific portion.
4. Classify each item into a category (vegetable, protein_lean, carb_refined, etc.).
5. Tag each item with quality attributes (fried, processed, added_sugar, etc.).
6. Calculate totals for the entire meal.
7. Provide a brief health insight.

Return JSON with: items (array), total_calories, total_protein, total_carbs, 
total_fat, health_score, insight.
"""

        try:
            response = self.model.generate_content(
                [{"mime_type": "image/jpeg", "data": base64_image}, prompt],
                generation_config={"response_mime_type": "application/json"},
            )

            raw_result = json.loads(response.text)
            analysis = NutritionAnalysisResponse(**raw_result)

            # Recalculate health score deterministically
            analysis.health_score = self.calculate_health_score(analysis)

            return analysis
        except Exception as e:
            print(f"Nutrition analysis error: {e}")
            raise
