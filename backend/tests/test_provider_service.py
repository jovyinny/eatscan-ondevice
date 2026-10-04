import asyncio
from types import SimpleNamespace

from app.config import settings
from app.services.openai_compatible_service import OpenAICompatibleService


def configure_test_provider(monkeypatch) -> None:
    monkeypatch.setattr(settings, "ai_api_key", "ci-test-key")
    monkeypatch.setattr(settings, "ai_model", "test/vision-model")
    monkeypatch.setattr(settings, "ai_base_url", "https://provider.example/v1")


def test_compatible_service_uses_shared_provider_settings(monkeypatch) -> None:
    configure_test_provider(monkeypatch)
    service = OpenAICompatibleService()

    assert service.expiry_model.model_name == "test/vision-model"
    assert service.expiry_model.provider.base_url == "https://provider.example/v1/"


def test_image_agent_receives_image_and_returns_structured_output(monkeypatch) -> None:
    configure_test_provider(monkeypatch)
    service = OpenAICompatibleService()

    class StubAgent:
        async def run(self, prompt):
            self.prompt = prompt
            return SimpleNamespace(output={"found": False})

    agent = StubAgent()
    result = asyncio.run(service._run_image_agent(agent, "Analyze this", "image-data"))

    assert result == {"found": False}
    assert agent.prompt[0] == "Analyze this"
    assert agent.prompt[1].url == "data:image/jpeg;base64,image-data"
