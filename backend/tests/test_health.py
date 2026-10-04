from fastapi.testclient import TestClient

from app.config import settings
from app.main import app


def test_health_endpoint_reports_healthy_status() -> None:
    response = TestClient(app).get("/health")

    assert response.status_code == 200
    assert response.json() == {
        "status": "healthy",
        "app": settings.app_name,
        "version": settings.app_version,
    }
