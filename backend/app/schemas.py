"""
Pydantic schemas for request/response models.
Matches TypeScript types from web/types.ts
"""

from pydantic import BaseModel, Field
from typing import List, Optional, Literal
from enum import Enum


# ============================================================================
# Request Schemas
# ============================================================================


class ImageAnalysisRequest(BaseModel):
    """Base request schema for image analysis endpoints."""

    image: str = Field(..., description="Base64 encoded image data")


class IngredientAnalysisRequest(ImageAnalysisRequest):
    """Request schema for ingredient analysis with dietary preferences."""

    preferences: List[str] = Field(
        default_factory=list,
        description="Dietary preferences/restrictions (e.g., 'vegan', 'gluten-free', 'lactose-free')",
    )


# ============================================================================
# Expiry Analysis Schemas
# ============================================================================


class ExpiryAnalysisResponse(BaseModel):
    """Response schema for expiry date analysis."""

    found: bool
    text_content_detected: Optional[str] = None
    date_text: Optional[str] = None
    expiry_date: Optional[str] = None
    manufacture_date: Optional[str] = None
    is_expired: Optional[bool] = None
    days_remaining: Optional[int] = None
    confidence: Literal["high", "medium", "low"]
    summary: str
    bounding_box: Optional[List[float]] = None


# ============================================================================
# Water Analysis Schemas
# ============================================================================


class Ingredient(BaseModel):
    """Individual ingredient/mineral in water composition."""

    name: str
    value: float
    unit: str
    extra: Optional[str] = None


class Composition(BaseModel):
    """Water composition with ingredients/minerals."""

    engridients: List[Ingredient]


class WaterAnalysisResponse(BaseModel):
    """Response schema for water label analysis."""

    composition: Composition
    ingredients_detected: List[str]
    claimed_ph: Optional[float] = None
    claimed_ph_source: Optional[str] = None
    computed_ph: float
    is_claim_accurate: bool
    risk_factors: List[str]
    scientific_explanation: str
    bounding_box: Optional[List[float]] = None


# ============================================================================
# Storage Analysis Schemas
# ============================================================================


class StorageLocation(str, Enum):
    """Storage location options."""

    FRIDGE = "fridge"
    FREEZER = "freezer"
    PANTRY = "pantry"
    COUNTER = "counter"


class StorageItem(BaseModel):
    """Individual food item with storage recommendations."""

    name: str
    location: StorageLocation
    duration: str
    tip: str
    icon: Optional[str] = None
    bounding_box: Optional[List[float]] = None


class StorageAnalysisResponse(BaseModel):
    """Response schema for storage analysis."""

    items: List[StorageItem]


# ============================================================================
# Ingredient Analysis Schemas
# ============================================================================


class IngredientStatus(str, Enum):
    """Safety status for ingredient analysis."""

    SAFE = "safe"
    CAUTION = "caution"
    UNSAFE = "unsafe"


class Severity(str, Enum):
    """Severity level for flagged ingredients."""

    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"


class IngredientIssue(BaseModel):
    """Flagged ingredient with reason and severity."""

    ingredient: str
    reason: str
    severity: Severity


class IngredientAnalysisResponse(BaseModel):
    """Response schema for ingredient analysis."""

    status: IngredientStatus
    verdict_title: str
    verdict_description: str
    additives_count: int
    ultra_processed: bool
    flagged_ingredients: List[IngredientIssue]
    positive_highlights: List[str]


# ============================================================================
# Nutrition Analysis Schemas
# ============================================================================


class FoodCategory(str, Enum):
    """Food category classification."""

    VEGETABLE = "vegetable"
    FRUIT = "fruit"
    PROTEIN_LEAN = "protein_lean"
    PROTEIN_FATTY = "protein_fatty"
    CARB_REFINED = "carb_refined"
    CARB_COMPLEX = "carb_complex"
    DAIRY = "dairy"
    FAT_OIL = "fat_oil"
    SWEET = "sweet"
    BEVERAGE = "beverage"
    OTHER = "other"


class Confidence(str, Enum):
    """Confidence level for analysis."""

    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"


class NutritionItem(BaseModel):
    """Individual food item with nutritional breakdown."""

    name: str
    calories: float
    protein_g: float
    carbs_g: float
    fat_g: float
    portion: str
    confidence: Confidence
    category: FoodCategory
    qualities: List[str] = Field(default_factory=list)


class NutritionAnalysisResponse(BaseModel):
    """Response schema for nutrition analysis."""

    items: List[NutritionItem]
    total_calories: float
    total_protein: float
    total_carbs: float
    total_fat: float
    health_score: float = Field(..., ge=1, le=10)
    insight: str
