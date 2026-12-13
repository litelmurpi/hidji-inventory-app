import pytest
from fastapi.testclient import TestClient
from app.config import settings
from app.main import app

client = TestClient(app)


def test_health_endpoint_returns_ok():
    res = client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["model_loaded"] is True
    assert "model_version" in body
    assert "llm_available" in body
    assert body["llm_model"] == "gemini-3.5-flash-lite"


def test_startup_fails_fast_when_internal_key_required_and_empty(monkeypatch):
    monkeypatch.setattr(settings, "require_internal_key", True)
    monkeypatch.setattr(settings, "ai_service_internal_key", "")

    with pytest.raises(RuntimeError, match="AI_SERVICE_INTERNAL_KEY"):
        with TestClient(app):
            pass


def test_intent_requires_internal_key_when_configured(monkeypatch):
    monkeypatch.setattr(settings, "ai_service_internal_key", "prod-secret-key")

    res_unauth = client.post("/v1/intent", json={"text": "cek stok susu"})
    assert res_unauth.status_code == 401
    assert res_unauth.json()["error"]["code"] == "UNAUTHORIZED"

    res_auth = client.post(
        "/v1/intent",
        json={"text": "cek stok susu"},
        headers={"X-Internal-Key": "prod-secret-key"},
    )
    assert res_auth.status_code == 200
