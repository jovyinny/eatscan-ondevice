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


def get_ai_service(provider: str = None) -> AIServiceProvider:
    """
    Factory function to get the AI service provider.

    Args:
        provider: Optional provider name ("gemini" or "openrouter").
                 If not specified, uses default from settings.

    Returns:
        AIServiceProvider instance
    """
    if provider is None:
        provider = settings.default_provider

    if provider == "openrouter":
        from app.services.openrouter_service import OpenRouterService

        return OpenRouterService()
    else:
        from app.services.gemini_service import GeminiService

        return GeminiService()


# Type aliases for dependency injection
APIKeyDep = Annotated[str, Header()]
AIServiceDep = Annotated[AIServiceProvider, None]
