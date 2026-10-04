"""Storage analysis endpoint.
"""

from fastapi import APIRouter, Depends, HTTPException

from app.dependencies import get_ai_service, validate_api_key
from app.schemas import ImageAnalysisRequest, StorageAnalysisResponse
from app.services.base import AIServiceProvider

router = APIRouter()


@router.post("/analyze", response_model=StorageAnalysisResponse)
async def analyze_storage(
    request: ImageAnalysisRequest,
    api_key: str = Depends(validate_api_key),
    ai_service: AIServiceProvider = Depends(get_ai_service),
):
    """Analyze food items for storage recommendations.

    Requires x-api-key header for authentication.

    Args:
        request: ImageAnalysisRequest with base64 encoded image

    Returns:
        StorageAnalysisResponse with storage recommendations and emojis

    """
    try:
        result = await ai_service.analyze_storage(request.image)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {e!s}")
