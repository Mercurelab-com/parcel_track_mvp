import logging
import httpx
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.db.base import Base
from app.db.database import get_db
from app.main import app
from app.models.agency_settings import AgencySettings
from app.models.support_ticket import SupportTicket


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


def test_get_settings_auto_creates_default_row(client, db_session):
    assert db_session.query(AgencySettings).count() == 0

    response = client.get("/api/v1/settings")
    assert response.status_code == 200
    data = response.json()

    assert data["id"] == 1
    assert data["agency_name"] == "ParcelTrack Logistics"
    assert data["avatar_url"] is None
    assert data["waybill_prefix"] == "PT"
    assert data["support_phone"] is None
    assert data["language"] == "en"
    assert data["currency"] == "XAF"
    assert data["primary_branch"] == "Akwa Hub • Douala"
    assert data["active_cities"] == [
        "Bamenda",
        "Douala",
        "Yaoundé",
        "Bafoussam",
        "Buea",
        "Limbe",
    ]
    assert data["enable_cod"] is True
    assert data["auto_whatsapp_alerts"] is True
    assert data["updated_at"] is not None
    assert db_session.query(AgencySettings).count() == 1


def test_put_settings_partial_and_full_updates(client):
    # Partial update on a fresh DB auto-creates and updates cleanly
    partial_resp = client.put(
        "/api/v1/settings",
        json={
            "agency_name": "Amour Mezam Express",
            "language": "fr",
            "waybill_prefix": "ame",
            "enable_cod": False,
        },
    )
    assert partial_resp.status_code == 200
    partial = partial_resp.json()
    assert partial["agency_name"] == "Amour Mezam Express"
    assert partial["language"] == "fr"
    assert partial["waybill_prefix"] == "AME"
    assert partial["enable_cod"] is False
    # Untouched fields retain defaults
    assert partial["currency"] == "XAF"
    assert partial["auto_whatsapp_alerts"] is True

    # Update avatar data URI, branches, cities, phone, and toggle alerts
    data_uri = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII="
    full_resp = client.put(
        "/api/v1/settings",
        json={
            "avatar_url": data_uri,
            "support_phone": "+237 677 123 456",
            "primary_branch": "Commercial Ave • Bamenda",
            "active_cities": ["Bamenda", "Douala", "Yaoundé", "douala"],
            "auto_whatsapp_alerts": False,
        },
    )
    assert full_resp.status_code == 200
    full = full_resp.json()
    assert full["avatar_url"] == data_uri
    assert full["support_phone"] == "+237 677 123 456"
    assert full["primary_branch"] == "Commercial Ave • Bamenda"
    assert full["active_cities"] == ["Bamenda", "Douala", "Yaoundé"]
    assert full["auto_whatsapp_alerts"] is False
    assert full["agency_name"] == "Amour Mezam Express"

    # Explicitly clear nullable avatar_url back to None
    clear_resp = client.put("/api/v1/settings", json={"avatar_url": None})
    assert clear_resp.status_code == 200
    assert clear_resp.json()["avatar_url"] is None


def test_put_settings_rejects_invalid_language(client):
    resp = client.put("/api/v1/settings", json={"language": "es"})
    assert resp.status_code == 422


def test_create_support_ticket_persists_and_sends_telegram(
    client, db_session, monkeypatch
):
    monkeypatch.setenv("TELEGRAM_BOT_TOKEN", "999999:SUPPORT_TOKEN")
    monkeypatch.setenv("TELEGRAM_CHAT_ID", "-100111222333")

    captured: dict = {}

    async def fake_post(self, url, json=None, **kwargs):
        captured["url"] = url
        captured["json"] = json
        request = httpx.Request("POST", url)
        return httpx.Response(200, json={"ok": True}, request=request)

    monkeypatch.setattr(httpx.AsyncClient, "post", fake_post)

    response = client.post(
        "/api/v1/support/tickets",
        json={
            "agency_name": "Amour Mezam Express",
            "branch_name": "Akwa Hub • Douala",
            "category": "Billing",
            "subject": "Need invoice for Q4",
            "message": "Please share the updated monthly invoice.",
            "contact_phone": "+237 699 555 444",
        },
    )

    assert response.status_code == 201
    data = response.json()
    assert data["id"] >= 1
    assert data["agency_name"] == "Amour Mezam Express"
    assert data["branch_name"] == "Akwa Hub • Douala"
    assert data["category"] == "Billing"
    assert data["subject"] == "Need invoice for Q4"
    assert data["status"] == "OPEN"

    saved = db_session.query(SupportTicket).filter(SupportTicket.id == data["id"]).first()
    assert saved is not None
    assert saved.subject == "Need invoice for Q4"

    assert captured["url"] == "https://api.telegram.org/bot999999:SUPPORT_TOKEN/sendMessage"
    assert captured["json"]["chat_id"] == "-100111222333"
    assert captured["json"]["parse_mode"] == "Markdown"
    assert "Need invoice for Q4" in captured["json"]["text"]


def test_create_support_ticket_skips_telegram_when_unset(
    client, monkeypatch, caplog
):
    monkeypatch.delenv("TELEGRAM_BOT_TOKEN", raising=False)
    monkeypatch.delenv("TELEGRAM_CHAT_ID", raising=False)

    with caplog.at_level(logging.WARNING):
        response = client.post(
            "/api/v1/support/tickets",
            json={
                "category": "Technical",
                "subject": "Waybill scanner issue",
                "message": "Barcode reader not focusing on mobile browser.",
            },
        )

    assert response.status_code == 201
    data = response.json()
    assert data["agency_name"] == "ParcelTrack Logistics"
    assert data["branch_name"] == "Akwa Hub • Douala"
    assert any("Skipping Telegram alert" in rec.message for rec in caplog.records)
