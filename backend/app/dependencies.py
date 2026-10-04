"""
Dependency injection for FastAPI routes.
Includes API key validation and service provider factory.
"""

from fastapi import Header, HTTPException, status
from typing import Annotated
from app.config import settings
from app.services.base import AIServiceProvider


async def validate_api_key(x_api_key: Annotated[str, Header()]) -> str:
    """
    Validate the x-api-key header against configured API keys.

    Args:
        x_api_key: API key from request header

    Returns:
        The validated API key

    Raises:
        HTTPException: 401 if API key is invalid or missing
    """
    if not x_api_key:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing x-api-key header"
        )

    if x_api_key not in settings.allowed_api_keys:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid API key"
        )

    return x_api_key


def get_ai_service() -> AIServiceProvider:
    """
    Create the service for the configured AI provider.

    Returns:
        AIServiceProvider instance
    """
    selected_provider = settings.ai_provider.strip().lower()

    if selected_provider == "gemini":
        from app.services.gemini_service import GeminiService

        return GeminiService()

    if not selected_provider:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="AI_PROVIDER must be configured.",
        )

    from app.services.openai_compatible_service import OpenAICompatibleService

    return OpenAICompatibleService()


# Type aliases for dependency injection
APIKeyDep = Annotated[str, Header()]
AIServiceDep = Annotated[AIServiceProvider, None]
