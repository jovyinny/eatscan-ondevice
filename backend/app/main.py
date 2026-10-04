"""
FastAPI application entry point.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.routes import expiry, water, storage, ingredients, nutrition


# Initialize FastAPI app
app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="AI-powered food analysis API with expiry detection, water analysis, storage recommendations, ingredient checking, and nutrition analysis.",
    docs_url="/docs",
    redoc_url="/redoc",
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(expiry.router, prefix="/api/v1/expiry", tags=["Expiry Analysis"])
app.include_router(water.router, prefix="/api/v1/water", tags=["Water Analysis"])
app.include_router(storage.router, prefix="/api/v1/storage", tags=["Storage Analysis"])
app.include_router(
    ingredients.router, prefix="/api/v1/ingredients", tags=["Ingredient Analysis"]
)
app.include_router(
    nutrition.router, prefix="/api/v1/nutrition", tags=["Nutrition Analysis"]
)


@app.get("/health", tags=["Health"])
async def health_check():
    """Health check endpoint."""
    return {
        "status": "healthy",
        "app": settings.app_name,
        "version": settings.app_version,
    }


@app.get("/", tags=["Root"])
async def root():
    """Root endpoint with API information."""
    return {
        "message": "Welcome to EatScan API",
        "version": settings.app_version,
        "docs": "/docs",
        "health": "/health",
    }
