"""Nutrition analysis endpoint."""

from fastapi import APIRouter, Depends, HTTPException

from app.dependencies import get_ai_service, validate_api_key
from app.schemas import ImageAnalysisRequest, NutritionAnalysisResponse
from app.services.base import AIServiceProvider

router = APIRouter()


@router.post("/analyze", response_model=NutritionAnalysisResponse)
async def analyze_nutrition(
    request: ImageAnalysisRequest,
    api_key: str = Depends(validate_api_key),
    ai_service: AIServiceProvider = Depends(get_ai_service),
):
    """Analyze meal image for nutritional breakdown.

    Requires x-api-key header for authentication.

    Args:
        request: ImageAnalysisRequest with base64 encoded image

    Returns:
        NutritionAnalysisResponse with nutritional information and health score

    """
    try:
        result = await ai_service.analyze_nutrition(request.image)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {e!s}")
