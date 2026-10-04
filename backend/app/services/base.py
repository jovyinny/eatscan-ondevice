"""
Abstract base class for AI service providers.
Allows easy integration of multiple AI providers (Gemini, OpenAI, Claude, etc.)
"""

from datetime import datetime, date
from abc import ABC, abstractmethod
from typing import List, Dict, Tuple, Optional
from app.schemas import (
    ExpiryAnalysisResponse,
    WaterAnalysisResponse,
    StorageAnalysisResponse,
    IngredientAnalysisResponse,
    NutritionAnalysisResponse,
    Composition,
)


class AIServiceProvider(ABC):
    """
    Abstract base class for AI service providers.
    Implement this interface to add support for different AI providers.
    """

    # ========================================================================
    # Helper Functions
    # ========================================================================

    @staticmethod
    def get_current_local_date() -> str:
        """Get current date in YYYY-MM-DD format."""
        return date.today().isoformat()

    @staticmethod
    def format_duration(total_days: int) -> str:
        """Format duration into years, months, and days."""
        abs_days = abs(total_days)
        if abs_days == 0:
            return "0 days"

        years = abs_days // 365
        remainder_year = abs_days % 365
        months = remainder_year // 30
        days = remainder_year % 30

        parts = []
        if years > 0:
            parts.append(f"{years} year{'s' if years != 1 else ''}")
        if months > 0:
            parts.append(f"{months} month{'s' if months != 1 else ''}")
        if days > 0:
            parts.append(f"{days} day{'s' if days != 1 else ''}")

        if not parts:
            return "0 days"
        if len(parts) == 1:
            return parts[0]

        last = parts.pop()
        return f"{', '.join(parts)} and {last}"

    @staticmethod
    def calculate_expiry_metrics(target_date_str: Optional[str]) -> Dict:
        """Calculate expiry metrics from target date."""
        if not target_date_str:
            return {"is_expired": None, "days_remaining": None}

        try:
            today = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
            parts = target_date_str.split("-")

            if len(parts) == 3:
                y, m, d = map(int, parts)
            elif len(parts) == 2:
                y, m = map(int, parts)
                # Get last day of month
                if m == 12:
                    d = 31
                else:
                    next_month = datetime(y, m + 1, 1)
                    d = (next_month - datetime.timedelta(days=1)).day
            else:
                return {"is_expired": None, "days_remaining": None}

            target = datetime(y, m, d)
            diff_days = (target - today).days

            return {"is_expired": diff_days < 0, "days_remaining": diff_days}
        except Exception as e:
            print(f"Date calculation error: {e}")
            return {"is_expired": None, "days_remaining": None}

    @staticmethod
    def generate_expiry_summary(
        found: bool,
        expiry_date: Optional[str],
        mfg_date: Optional[str],
        is_expired: Optional[bool],
        days_remaining: Optional[int],
    ) -> str:
        """Generate human-readable expiry summary."""
        if not found or not expiry_date:
            return "No clearly visible expiration date was detected. Please ensure the text is legible and try again."

        def format_date(date_str: str) -> str:
            try:
                parts = date_str.split("-")
                if len(parts) == 2:
                    y, m = map(int, parts)
                    dt = datetime(y, m, 1)
                    return dt.strftime("%B %Y")
                y, m, d = map(int, parts)
                dt = datetime(y, m, d)
                return dt.strftime("%B %d, %Y")
            except Exception:
                return date_str

        date_str = format_date(expiry_date)
        summary = ""

        if is_expired is True and days_remaining is not None:
            duration = AIServiceProvider.format_duration(days_remaining)
            summary = f"This product expired on {date_str}, which was approx {duration} ago. Do not consume."
        elif is_expired is False and days_remaining is not None:
            duration = AIServiceProvider.format_duration(days_remaining)
            summary = f"This product is safe. It expires on {date_str}, leaving you with {duration} to consume it."
        else:
            summary = f"The detected expiration date is {date_str}."

        if mfg_date:
            summary += f" It was manufactured on {format_date(mfg_date)}."

        return summary

    @staticmethod
    def calculate_water_ph(composition: Composition) -> Tuple[float, str]:
        """Calculate water pH based on composition using scientific algorithm."""
        ph = 7.0
        reasons = []

        ingredients = composition.engridients
        lower_ing_names = [i.name.lower() for i in ingredients]

        # Detection of water type
        is_carbonated = any(
            "sparkling" in n or "carbonated" in n or "co2" in n for n in lower_ing_names
        )
        is_distilled_ro = any(
            "reverse osmosis" in n or "distilled" in n or "purified" in n
            for n in lower_ing_names
        )
        is_ionized = any("ionized" in n or "electrolysis" in n for n in lower_ing_names)

        # Detection of chemical agents
        has_citric = any(
            "citric" in n or "lemon" in n or "acid" in n or "juice" in n
            for n in lower_ing_names
        )
        has_hydroxide = any(
            "hydroxide" in n or "potassium oh" in n or "sodium oh" in n
            for n in lower_ing_names
        )
        bicarb = next(
            (
                i
                for i in ingredients
                if "bicarbonate" in i.name.lower() or "hco3" in i.name.lower()
            ),
            None,
        )

        # Scientific logic flow
        if has_citric:
            ph = 3.5
            reasons.append("Citric/Organic acids detected (Strong Acidification).")
            if is_carbonated:
                reasons.append("Carbonation adds carbonic acid.")
        elif is_carbonated:
            ph = 5.0
            reasons.append("Dissolved CO2 forms Carbonic Acid (lowers pH).")
            if bicarb and bicarb.value > 200:
                ph += 0.8
                reasons.append(
                    f"High Bicarbonates ({bicarb.value}mg/L) provide slight buffering."
                )
        elif has_hydroxide:
            ph = 9.5
            reasons.append("Added Hydroxides (Strong Base) drive pH significantly up.")
        elif is_ionized:
            ph = 9.0
            reasons.append("Ionization process concentrates OH- ions.")
        else:
            if is_distilled_ro:
                ph = 6.5
                reasons.append(
                    "Purified/RO water lacks mineral buffers, absorbing atmospheric CO2."
                )
            else:
                ph = 7.2
                reasons.append("Natural Spring Water baseline.")

            if bicarb and bicarb.value > 0:
                val = bicarb.value
                boost = 0

                if val < 50:
                    boost = 0.1
                    reasons.append("Low mineral buffer content.")
                elif val < 150:
                    boost = 0.4
                    reasons.append(
                        f"Moderate Bicarbonates ({val}mg/L) provide stability."
                    )
                elif val < 300:
                    boost = 0.8
                    reasons.append(
                        f"Significant Bicarbonates ({val}mg/L) raise alkalinity."
                    )
                else:
                    boost = 1.2
                    reasons.append(
                        f"High Bicarbonate load ({val}mg/L) creates strong buffer."
                    )

                ph += boost

            label_says_alkaline = any("alkaline" in n for n in lower_ing_names)
            if label_says_alkaline and ph < 8.0:
                ph = 8.0
                reasons.append("Label claims 'Alkaline' (likely process-based).")

        # Clamp pH
        ph = max(3.0, min(11.0, ph))
        ph = round(ph, 1)

        return ph, " ".join(reasons)

    @staticmethod
    def calculate_health_score(analysis: NutritionAnalysisResponse) -> float:
        """Calculate deterministic health score from nutrition analysis."""
        score = 5.0

        # Macro balance
        total_cals = analysis.total_calories
        if total_cals > 0:
            protein_ratio = (analysis.total_protein * 4) / total_cals
            if protein_ratio > 0.3:
                score += 1.5
            elif protein_ratio > 0.2:
                score += 1.0
            elif protein_ratio > 0.1:
                score += 0.5

        # Item quality analysis
        vegetable_count = 0
        fruit_count = 0
        ultra_processed_count = 0
        fried_count = 0
        sugar_count = 0

        for item in analysis.items:
            if item.category.value == "vegetable":
                score += 1.0
                vegetable_count += 1
            if item.category.value == "fruit":
                score += 0.5
                fruit_count += 1
            if item.category.value == "protein_lean":
                score += 1.0
            if item.category.value == "carb_complex":
                score += 0.5
            if item.category.value == "fat_oil" and any(
                x in item.name.lower() for x in ["avocado", "nut", "olive"]
            ):
                score += 0.5

            # Negatives
            if item.category.value == "sweet" or "added_sugar" in item.qualities:
                score -= 1.5
                sugar_count += 1
            if item.category.value == "carb_refined":
                score -= 0.5
            if "fried" in item.qualities or "deep_fried" in item.qualities:
                score -= 2.0
                fried_count += 1
            if "processed" in item.qualities or "ultra_processed" in item.qualities:
                score -= 1.0
                ultra_processed_count += 1

        # Variety bonus
        if vegetable_count >= 2:
            score += 0.5

        # Penalties for excess
        if ultra_processed_count >= 2:
            score -= 1.0
        if sugar_count >= 2:
            score -= 1.0

        return max(1.0, min(10.0, round(score, 1)))

    @staticmethod
    def get_emoji_for_food(name: str) -> str:
        """Get emoji for food item."""
        food_emojis = {
            "apple": "🍎",
            "green apple": "🍏",
            "banana": "🍌",
            "orange": "🍊",
            "lemon": "🍋",
            "avocado": "🥑",
            "tomato": "🍅",
            "grape": "🍇",
            "watermelon": "🍉",
            "strawberry": "🍓",
            "blueberry": "🫐",
            "mango": "🥭",
            "pineapple": "🍍",
            "potato": "🥔",
            "carrot": "🥕",
            "onion": "🧅",
            "cucumber": "🥒",
            "broccoli": "🥦",
            "mushroom": "🍄",
            "corn": "🌽",
            "egg": "🥚",
            "milk": "🥛",
            "cheese": "🧀",
            "chicken": "🍗",
            "beef": "🥩",
            "fish": "🐟",
            "shrimp": "🍤",
            "bread": "🍞",
            "rice": "🍚",
            "pasta": "🍝",
            "coffee": "☕",
            "water": "💧",
        }

        lower = name.lower()

        # Direct match
        if lower in food_emojis:
            return food_emojis[lower]

        # Contains match
        sorted_keys = sorted(food_emojis.keys(), key=len, reverse=True)
        for key in sorted_keys:
            if key in lower:
                return food_emojis[key]

        # Category fallbacks
        if "berry" in lower:
            return "🫐"
        if "fruit" in lower:
            return "🍎"
        if "vegetable" in lower or "veggie" in lower:
            return "🥦"
        if "meat" in lower:
            return "🥩"

        return "🍱"

    @abstractmethod
    async def analyze_expiry(self, base64_image: str) -> ExpiryAnalysisResponse:
        """
        Analyze product image for expiry date detection.

        Args:
            base64_image: Base64 encoded image data

        Returns:
            ExpiryAnalysisResponse with expiry information
        """
        pass

    @abstractmethod
    async def analyze_water(self, base64_image: str) -> WaterAnalysisResponse:
        """
        Analyze water bottle label for composition and pH.

        Args:
            base64_image: Base64 encoded image data

        Returns:
            WaterAnalysisResponse with water analysis
        """
        pass

    @abstractmethod
    async def analyze_storage(self, base64_image: str) -> StorageAnalysisResponse:
        """
        Analyze food items for storage recommendations.

        Args:
            base64_image: Base64 encoded image data

        Returns:
            StorageAnalysisResponse with storage recommendations
        """
        pass

    @abstractmethod
    async def analyze_ingredients(
        self, base64_image: str, preferences: List[str]
    ) -> IngredientAnalysisResponse:
        """
        Analyze ingredient label for dietary compliance.

        Args:
            base64_image: Base64 encoded image data
            preferences: List of dietary preferences/restrictions

        Returns:
            IngredientAnalysisResponse with ingredient analysis
        """
        pass

    @abstractmethod
    async def analyze_nutrition(self, base64_image: str) -> NutritionAnalysisResponse:
        """
        Analyze meal image for nutritional breakdown.

        Args:
            base64_image: Base64 encoded image data

        Returns:
            NutritionAnalysisResponse with nutrition information
        """
        pass
