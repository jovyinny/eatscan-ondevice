"""
Expiry analysis endpoint.
"""

from fastapi import APIRouter, Depends, HTTPException, Query
from app.schemas import ImageAnalysisRequest, ExpiryAnalysisResponse
from app.dependencies import validate_api_key, get_ai_service

router = APIRouter()


@router.post("/analyze", response_model=ExpiryAnalysisResponse)
async def analyze_expiry(
    request: ImageAnalysisRequest,
    api_key: str = Depends(validate_api_key),
    provider: str = Query(
        None, description="AI provider: 'gemini' or the configured AI_PROVIDER"
    ),
):
    """
    Analyze product image for expiry date detection.

    Requires x-api-key header for authentication.

    Args:
        request: ImageAnalysisRequest with base64 encoded image
        provider: Optional AI provider selection

    Returns:
        ExpiryAnalysisResponse with expiry information
    """
    try:
        ai_service = get_ai_service(provider)
        result = await ai_service.analyze_expiry(request.image)
        return result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")
