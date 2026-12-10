import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.db.base import Base
from app.db.database import ensure_schema_migrations, get_db
from app.main import app
from app.models.parcel import Parcel
from app.models.parcel_status_history import ParcelStatusHistory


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


def _create_sample_parcel(client, description="Box of goods"):
    resp = client.post(
        "/api/parcels",
        json={
            "sender_name": "John Sender",
            "sender_phone": "677111222",
            "recipient_name": "Jane Recipient",
            "recipient_phone": "699333444",
            "origin": "Douala",
            "destination": "Bamenda",
            "description": description,
        },
    )
    assert resp.status_code == 201
    return resp.json()


def test_create_list_dispatch_and_arrive_manifest(client, db_session):
    p1 = _create_sample_parcel(client, "Carton A")
    p2 = _create_sample_parcel(client, "Carton B")

    create_resp = client.post(
        "/api/v1/manifests",
        json={
            "origin_city": "Douala",
            "destination_city": "Bamenda",
            "vehicle_plate": "lt-492-ab",
            "driver_name": "Emmanuel Tabi",
            "driver_phone": "+237 677 889 900",
            "departure_time": "2026-12-10T08:30:00Z",
            "parcel_ids": [p1["id"], p2["id"]],
        },
    )
    assert create_resp.status_code == 201
    manifest = create_resp.json()

    assert manifest["manifest_code"].startswith("MAN-")
    assert manifest["vehicle_plate"] == "LT-492-AB"
    assert manifest["status"] == "LOADING"
    assert manifest["parcel_count"] == 2
    assert len(manifest["parcels"]) == 2
    assert {p["id"] for p in manifest["parcels"]} == {p1["id"], p2["id"]}
    assert all(p["manifest_id"] == manifest["id"] for p in manifest["parcels"])

    # Cannot mark arrived before dispatch
    early_arrive = client.post(f"/api/v1/manifests/{manifest['id']}/arrive")
    assert early_arrive.status_code == 400

    # Dispatch atomically updates manifest + attached REGISTERED parcels
    dispatch_resp = client.post(f"/api/v1/manifests/{manifest['id']}/dispatch")
    assert dispatch_resp.status_code == 200
    dispatched = dispatch_resp.json()
    assert dispatched["status"] == "IN_TRANSIT"
    assert all(p["status"] == "IN_TRANSIT" for p in dispatched["parcels"])

    # Verify audit history was recorded for both parcels
    history_rows = (
        db_session.query(ParcelStatusHistory)
        .filter(ParcelStatusHistory.status == "IN_TRANSIT")
        .all()
    )
    assert len(history_rows) == 2

    # Arrive atomically updates manifest + attached IN_TRANSIT parcels
    arrive_resp = client.post(f"/api/v1/manifests/{manifest['id']}/arrive")
    assert arrive_resp.status_code == 200
    arrived = arrive_resp.json()
    assert arrived["status"] == "ARRIVED"
    assert all(p["status"] == "ARRIVED" for p in arrived["parcels"])

    # List returns manifests ordered newest first
    second_resp = client.post(
        "/api/v1/manifests",
        json={
            "origin_city": "Yaoundé",
            "destination_city": "Bafoussam",
            "vehicle_plate": "CE-110-XY",
            "driver_name": "Paul Ndi",
            "parcel_ids": [],
        },
    )
    assert second_resp.status_code == 201

    list_resp = client.get("/api/v1/manifests")
    assert list_resp.status_code == 200
    manifests = list_resp.json()
    assert len(manifests) == 2
    assert manifests[0]["id"] == second_resp.json()["id"]
    assert manifests[0]["parcel_count"] == 0
    assert manifests[1]["id"] == manifest["id"]
    assert manifests[1]["parcel_count"] == 2


def test_create_manifest_rejects_non_registered_or_duplicate_parcels(client):
    p1 = _create_sample_parcel(client, "Already moving")
    patch_resp = client.patch(
        f"/api/parcels/{p1['tracking_id']}/status",
        json={"status": "IN_TRANSIT", "note": "Manual dispatch"},
    )
    assert patch_resp.status_code == 200

    bad_resp = client.post(
        "/api/v1/manifests",
        json={
            "origin_city": "Douala",
            "destination_city": "Bamenda",
            "vehicle_plate": "LT-100-AA",
            "driver_name": "Driver A",
            "parcel_ids": [p1["id"]],
        },
    )
    assert bad_resp.status_code == 400


def test_ensure_schema_migrations_adds_manifest_id_to_legacy_parcels_table():
    legacy_engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    with legacy_engine.begin() as conn:
        conn.execute(
            text(
                """
                CREATE TABLE trip_manifests (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    manifest_code VARCHAR(30) NOT NULL UNIQUE
                )
                """
            )
        )
        conn.execute(
            text(
                """
                CREATE TABLE parcels (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    tracking_id VARCHAR(30) NOT NULL UNIQUE
                )
                """
            )
        )

    assert "manifest_id" not in {
        c["name"] for c in inspect(legacy_engine).get_columns("parcels")
    }

    ensure_schema_migrations(legacy_engine)

    assert "manifest_id" in {
        c["name"] for c in inspect(legacy_engine).get_columns("parcels")
    }
    # Idempotent second run
    ensure_schema_migrations(legacy_engine)
