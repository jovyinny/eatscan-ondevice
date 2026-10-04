"""Ingredient analysis endpoint."""

from fastapi import APIRouter, Depends, HTTPException

from app.dependencies import get_ai_service, validate_api_key
from app.schemas import IngredientAnalysisRequest, IngredientAnalysisResponse
from app.services.base import AIServiceProvider

router = APIRouter()


@router.post("/analyze", response_model=IngredientAnalysisResponse)
async def analyze_ingredients(
    request: IngredientAnalysisRequest,
    api_key: str = Depends(validate_api_key),
    ai_service: AIServiceProvider = Depends(get_ai_service),
):
    """Analyze ingredient label for dietary compliance.

    Requires x-api-key header for authentication.

    Args:
        request: IngredientAnalysisRequest with base64 image and dietary preferences

    Returns:
        IngredientAnalysisResponse with ingredient safety analysis

    """
    try:
        result = await ai_service.analyze_ingredients(
            request.image,
            request.preferences,
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {e!s}")
