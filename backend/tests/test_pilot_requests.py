import logging
import httpx
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.config import parse_allowed_origins
from app.db.base import Base
from app.db.database import get_db
from app.main import app
from app.models.pilot_request import PilotRequest


@pytest.fixture()
def db_session():
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=engine)


@pytest.fixture()
def client(db_session):
    def override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def test_create_pilot_request_with_defaults_and_unset_telegram(
    client, db_session, monkeypatch, caplog
):
    monkeypatch.delenv("TELEGRAM_BOT_TOKEN", raising=False)
    monkeypatch.delenv("TELEGRAM_CHAT_ID", raising=False)

    with caplog.at_level(logging.WARNING):
        response = client.post(
            "/api/v1/public/pilot-requests",
            json={
                "full_name": "  Jean-Paul Ndong  ",
                "company_name": "Amour Mezam Express",
                "whatsapp_phone": "+237 677 123 456",
            },
        )

    assert response.status_code == 201
    data = response.json()
    assert data["id"] >= 1
    assert data["full_name"] == "Jean-Paul Ndong"
    assert data["company_name"] == "Amour Mezam Express"
    assert data["whatsapp_phone"] == "+237 677 123 456"
    assert data["product_or_tier"] == "ParcelTrack"
    assert data["branch_count"] is None
    assert data["notes"] is None
    assert data["status"] == "NEW"
    assert data["created_at"] is not None

    saved = db_session.query(PilotRequest).filter(PilotRequest.id == data["id"]).first()
    assert saved is not None
    assert saved.company_name == "Amour Mezam Express"
    assert any("Skipping Telegram alert" in rec.message for rec in caplog.records)


def test_create_pilot_request_with_all_fields_and_telegram_alert(
    client, monkeypatch
):
    monkeypatch.setenv("TELEGRAM_BOT_TOKEN", "123456:TEST_TOKEN")
    monkeypatch.setenv("TELEGRAM_CHAT_ID", "-100987654321")

    captured: dict = {}

    async def fake_post(self, url, json=None, **kwargs):
        captured["url"] = url
        captured["json"] = json
        request = httpx.Request("POST", url)
        return httpx.Response(200, json={"ok": True}, request=request)

    monkeypatch.setattr(httpx.AsyncClient, "post", fake_post)

    response = client.post(
        "/api/v1/public/pilot-requests",
        json={
            "full_name": "Marie_Claire *Test*",
            "company_name": "Musango Bus Service",
            "whatsapp_phone": "+237 699 000 111",
            "product_or_tier": "ParcelTrack Enterprise",
            "branch_count": "6-10",
            "notes": "Need Douala, Yaounde, and Bamenda offices onboarded.",
        },
    )

    assert response.status_code == 201
    data = response.json()
    assert data["product_or_tier"] == "ParcelTrack Enterprise"
    assert data["branch_count"] == "6-10"
    assert data["notes"] == "Need Douala, Yaounde, and Bamenda offices onboarded."

    assert captured["url"] == "https://api.telegram.org/bot123456:TEST_TOKEN/sendMessage"
    assert captured["json"]["chat_id"] == "-100987654321"
    assert captured["json"]["parse_mode"] == "Markdown"
    assert "Musango Bus Service" in captured["json"]["text"]
    assert "ParcelTrack Enterprise" in captured["json"]["text"]
    assert "Marie\\_Claire \\*Test\\*" in captured["json"]["text"]


def test_create_pilot_request_survives_telegram_http_error(
    client, monkeypatch, caplog
):
    monkeypatch.setenv("TELEGRAM_BOT_TOKEN", "123456:TEST_TOKEN")
    monkeypatch.setenv("TELEGRAM_CHAT_ID", "-100987654321")

    async def failing_post(self, url, json=None, **kwargs):
        raise httpx.ConnectTimeout("timeout")

    monkeypatch.setattr(httpx.AsyncClient, "post", failing_post)

    with caplog.at_level(logging.WARNING):
        response = client.post(
            "/api/v1/public/pilot-requests",
            json={
                "full_name": "Paul Biyafo",
                "company_name": "General Express",
                "whatsapp_phone": "677000999",
            },
        )

    assert response.status_code == 201
    assert any("Telegram alert HTTP error" in rec.message for rec in caplog.records)


@pytest.mark.parametrize(
    "payload",
    [
        {"full_name": "   ", "company_name": "Agency", "whatsapp_phone": "677123456"},
        {"full_name": "Alice", "company_name": "", "whatsapp_phone": "677123456"},
        {"full_name": "Alice", "company_name": "Agency", "whatsapp_phone": "   "},
        {"company_name": "Agency", "whatsapp_phone": "677123456"},
    ],
)
def test_create_pilot_request_validation_rejects_empty_required_fields(client, payload):
    response = client.post("/api/v1/public/pilot-requests", json=payload)
    assert response.status_code == 422


def test_cors_preflight_allows_localhost_5173(client):
    response = client.options(
        "/api/v1/public/pilot-requests",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type",
        },
    )
    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == "http://localhost:5173"
    allowed_methods = response.headers.get("access-control-allow-methods", "")
    assert "POST" in allowed_methods
    assert "OPTIONS" in allowed_methods


def test_parse_allowed_origins_merges_env_and_strips_slashes():
    origins = parse_allowed_origins(
        "https://nexorasolutions-web.vercel.app/, http://localhost:5173"
    )
    assert "http://localhost:5173" in origins
    assert "https://nexorasolutions-web.vercel.app" in origins
    assert origins.count("http://localhost:5173") == 1

    json_origins = parse_allowed_origins('["https://custom.vercel.app/"]')
    assert "http://localhost:5173" in json_origins
    assert "https://custom.vercel.app" in json_origins
