"""
Application configuration using Pydantic Settings.
Loads environment variables from .env file.
"""

from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import List


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    # API Keys
    gemini_api_key: str
    openrouter_api_key: str
    api_keys: str  # Comma-separated list of valid API keys

    # CORS
    cors_origins: str = "http://localhost:3000,http://localhost:5173"

    # OpenRouter Models
    openrouter_expiry_model: str = "amazon/nova-2-lite"
    openrouter_water_model: str = "nvidia/llama-3.1-nemotron-70b-instruct"

    # App Info
    app_name: str = "EatScan API"
    app_version: str = "1.0.0"
    debug: bool = False
    default_provider: str = "gemini"  # gemini or openrouter

    model_config = SettingsConfigDict(
        env_file=".env", env_file_encoding="utf-8", case_sensitive=False
    )

    @property
    def allowed_api_keys(self) -> List[str]:
        """Parse comma-separated API keys into a list."""
        return [key.strip() for key in self.api_keys.split(",") if key.strip()]

    @property
    def allowed_origins(self) -> List[str]:
        """Parse comma-separated CORS origins into a list."""
        return [
            origin.strip() for origin in self.cors_origins.split(",") if origin.strip()
        ]


# Global settings instance
settings = Settings()
