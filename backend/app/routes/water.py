"""Water analysis endpoint.
"""

from fastapi import APIRouter, Depends, HTTPException, Query

from app.dependencies import get_ai_service, validate_api_key
from app.schemas import ImageAnalysisRequest, WaterAnalysisResponse

router = APIRouter()


@router.post("/analyze", response_model=WaterAnalysisResponse)
async def analyze_water(
    request: ImageAnalysisRequest,
    api_key: str = Depends(validate_api_key),
    provider: str = Query(
        None, description="AI provider: 'gemini' or the configured AI_PROVIDER"
    ),
):
    """Analyze water bottle label for composition and pH.

    Requires x-api-key header for authentication.

    Args:
        request: ImageAnalysisRequest with base64 encoded image
        provider: Optional AI provider selection

    Returns:
        WaterAnalysisResponse with water composition and pH analysis

    """
    try:
        ai_service = get_ai_service(provider)
        result = await ai_service.analyze_water(request.image)
        return result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {e!s}")
