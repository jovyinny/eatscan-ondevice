# EatScan FastAPI Backend

AI-powered food analysis API with expiry detection, water analysis, storage recommendations, ingredient checking, and nutrition analysis.

## Features

- 🔍 **Expiry Analysis** - Detect expiration dates on product packaging
- 💧 **Water Analysis** - Analyze water composition and pH levels
- 📦 **Storage Analysis** - Get optimal food storage recommendations
- 🏷️ **Ingredient Analysis** - Check ingredients against dietary preferences
- 🍽️ **Nutrition Analysis** - Estimate nutritional content from meal images
- 🔌 **Multi-Provider Support** - Use Gemini or OpenRouter (Nova 2 Lite, Nemotron 70B)

## Tech Stack

- **FastAPI** - Modern, fast web framework
- **Pydantic** - Data validation using Python type annotations
- **PydanticAI** - Type-safe AI agent framework
- **Google Gemini** - AI-powered image analysis
- **OpenAI-compatible providers** - Configure providers such as OpenRouter or compatible APIs
- **Uvicorn** - ASGI server

## Project Structure

```
backend/
├── app/
│   ├── __init__.py
│   ├── main.py              # FastAPI application
│   ├── config.py            # Settings and configuration
│   ├── dependencies.py      # Dependency injection & API key validation
│   ├── schemas.py           # Pydantic models
│   ├── routes/              # API endpoints
│   │   ├── expiry.py
│   │   ├── water.py
│   │   ├── storage.py
│   │   ├── ingredients.py
│   │   └── nutrition.py
│   └── services/            # AI service providers
│       ├── base.py          # Abstract base class
│       └── gemini_service.py # Gemini implementation
├── requirements.txt
├── .env.example
└── README.md
```

## Setup

### 1. Install Dependencies

```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
```

### 2. Configure Environment

Copy `.env.example` to `.env` and fill in your credentials:

```bash
cp .env.example .env
```

Edit `.env`:
```env
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.0-flash-exp
AI_PROVIDER=openrouter
AI_MODEL=amazon/nova-2-lite
AI_BASE_URL=https://openrouter.ai/api/v1
AI_API_KEY=your_provider_api_key_here
API_KEYS=your_api_key_1,your_api_key_2
CORS_ORIGINS=http://localhost:3000,http://localhost:5173
DEFAULT_PROVIDER=gemini  # or the value of AI_PROVIDER
```

`AI_PROVIDER`, `AI_MODEL`, `AI_BASE_URL`, and `AI_API_KEY` configure one
OpenAI-compatible provider. Set the URL, model identifier, and key required by
your provider. `OPENROUTER_API_KEY` remains supported as a legacy fallback for
`AI_API_KEY`. Gemini has its own native API key and model settings.

### 3. Run the Server

```bash
uvicorn app.main:app --reload
```

The API will be available at `http://localhost:8000`

## API Documentation

Once the server is running, visit:
- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

## API Endpoints

All endpoints require `x-api-key` header for authentication.

### Provider Selection

You can choose between Gemini and the configured OpenAI-compatible provider by
adding a `provider` query parameter:
- `?provider=gemini` - Use Google Gemini (default)
- `?provider=openrouter` - Use the configured provider when `AI_PROVIDER=openrouter`
- `?provider=<AI_PROVIDER>` - Use the configured provider by its configured name

The existing `openrouter` provider value is retained for compatibility. OpenAI-
compatible expiry and water analysis use the configured model, URL, and API key.
Other analyses continue to use Gemini when the compatible provider is selected.

### Expiry Analysis
```http
POST /api/v1/expiry/analyze?provider=openrouter
Content-Type: application/json
x-api-key: your_api_key

{
  "image": "base64_encoded_image_data"
}
```

### Water Analysis
```http
POST /api/v1/water/analyze?provider=openrouter
Content-Type: application/json
x-api-key: your_api_key

{
  "image": "base64_encoded_image_data"
}
```

### Storage Analysis
```http
POST /api/v1/storage/analyze
Content-Type: application/json
x-api-key: your_api_key

{
  "image": "base64_encoded_image_data"
}
```

### Ingredient Analysis
```http
POST /api/v1/ingredients/analyze
Content-Type: application/json
x-api-key: your_api_key

{
  "image": "base64_encoded_image_data",
  "preferences": ["vegan", "gluten-free"]
}
```

### Nutrition Analysis
```http
POST /api/v1/nutrition/analyze
Content-Type: application/json
x-api-key: your_api_key

{
  "image": "base64_encoded_image_data"
}
```

## Adding New AI Providers

The service layer uses an abstract base class (`AIServiceProvider`) for easy integration of multiple AI providers:

1. Create a new service class in `app/services/` (e.g., `openai_service.py`)
2. Implement the `AIServiceProvider` interface
3. Update `app/dependencies.py` to return your new service

Example:
```python
from app.services.base import AIServiceProvider

class OpenAIService(AIServiceProvider):
    async def analyze_expiry(self, base64_image: str):
        # Your OpenAI implementation
        pass
```

## Security

- API key validation via `x-api-key` header
- CORS configuration for allowed origins
- Environment-based configuration
- No API keys in code

## Development

```bash
# Run with auto-reload
uvicorn app.main:app --reload

# Run on specific port
uvicorn app.main:app --reload --port 8080

# Run with specific host
uvicorn app.main:app --reload --host 0.0.0.0
```

## License

MIT
