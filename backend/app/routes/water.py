"""Water analysis endpoint.
"""

from fastapi import APIRouter, Depends, HTTPException

from app.dependencies import get_ai_service, validate_api_key
from app.schemas import ImageAnalysisRequest, WaterAnalysisResponse

router = APIRouter()


@router.post("/analyze", response_model=WaterAnalysisResponse)
async def analyze_water(
    request: ImageAnalysisRequest,
    api_key: str = Depends(validate_api_key),
):
    """Analyze water bottle label for composition and pH.

    Requires x-api-key header for authentication.

    Args:
        request: ImageAnalysisRequest with base64 encoded image
    Returns:
        WaterAnalysisResponse with water composition and pH analysis

    """
    try:
        ai_service = get_ai_service()
        result = await ai_service.analyze_water(request.image)
        return result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {e!s}")
