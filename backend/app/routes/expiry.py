"""
Expiry analysis endpoint.
"""

from fastapi import APIRouter, Depends, HTTPException
from app.schemas import ImageAnalysisRequest, ExpiryAnalysisResponse
from app.dependencies import validate_api_key, get_ai_service

router = APIRouter()


@router.post("/analyze", response_model=ExpiryAnalysisResponse)
async def analyze_expiry(
    request: ImageAnalysisRequest,
    api_key: str = Depends(validate_api_key),
):
    """
    Analyze product image for expiry date detection.

    Requires x-api-key header for authentication.

    Args:
        request: ImageAnalysisRequest with base64 encoded image
    Returns:
        ExpiryAnalysisResponse with expiry information
    """
    try:
        ai_service = get_ai_service()
        result = await ai_service.analyze_expiry(request.image)
        return result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")
