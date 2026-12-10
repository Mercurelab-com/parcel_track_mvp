import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.db.base import Base
from app.db.database import ensure_schema_migrations, get_db
from app.main import app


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


def _create_parcel(client, **extra):
    payload = {
        "sender_name": "Jean Sender",
        "sender_phone": "677123456",
        "recipient_name": "Marie Recipient",
        "recipient_phone": "690654321",
        "origin": "Douala",
        "destination": "Bamenda",
        "description": "Electronics box",
    }
    payload.update(extra)
    resp = client.post("/api/parcels", json=payload)
    assert resp.status_code == 201
    return resp.json()


def test_parcel_financial_defaults_and_custom_fields(client):
    # Backwards-compatible payload without financial fields
    default_p = _create_parcel(client)
    assert default_p["shipping_fee"] == 0.0
    assert default_p["cod_amount"] == 0.0
    assert default_p["payment_timing"] == "PAID_AT_ORIGIN"
    assert default_p["payment_method"] == "CASH"
    assert default_p["is_paid"] is True
    assert default_p["paid_branch"] == "Douala"

    # Pay-on-collection parcel auto-marks unpaid
    unpaid_p = _create_parcel(
        client,
        shipping_fee=3500,
        cod_amount=15000,
        payment_timing="PAY_ON_COLLECTION",
        payment_method="UNPAID",
    )
    assert unpaid_p["shipping_fee"] == 3500.0
    assert unpaid_p["cod_amount"] == 15000.0
    assert unpaid_p["payment_timing"] == "PAY_ON_COLLECTION"
    assert unpaid_p["payment_method"] == "UNPAID"
    assert unpaid_p["is_paid"] is False
    assert unpaid_p["paid_branch"] is None

    # Settle via PATCH /api/parcels/{tracking_id}
    settled = client.patch(
        f"/api/parcels/{unpaid_p['tracking_id']}",
        json={
            "is_paid": True,
            "payment_method": "ORANGE_MONEY",
            "paid_branch": "Bamenda Hub",
        },
    )
    assert settled.status_code == 200
    body = settled.json()
    assert body["is_paid"] is True
    assert body["payment_method"] == "ORANGE_MONEY"
    assert body["paid_branch"] == "Bamenda Hub"


def test_reconciliation_summary_and_shift_closing(client):
    # 1. Paid CASH at origin: 5000 XAF shipping
    _create_parcel(
        client,
        shipping_fee=5000,
        cod_amount=0,
        payment_timing="PAID_AT_ORIGIN",
        payment_method="CASH",
        is_paid=True,
    )
    # 2. Paid MTN MoMo at origin: 3000 XAF shipping + 20000 XAF CoD pending delivery
    _create_parcel(
        client,
        shipping_fee=3000,
        cod_amount=20000,
        payment_timing="PAID_AT_ORIGIN",
        payment_method="MTN_MOMO",
        is_paid=True,
    )
    # 3. Paid Orange Money at origin: 4000 XAF shipping
    _create_parcel(
        client,
        shipping_fee=4000,
        cod_amount=0,
        payment_timing="PAID_AT_ORIGIN",
        payment_method="ORANGE_MONEY",
        is_paid=True,
    )
    # 4. Unpaid Pay-on-collection: 2500 shipping + 10000 CoD = 12500 uncollected
    _create_parcel(
        client,
        shipping_fee=2500,
        cod_amount=10000,
        payment_timing="PAY_ON_COLLECTION",
        payment_method="UNPAID",
        is_paid=False,
    )

    summary_resp = client.get("/api/v1/reconciliation/summary")
    assert summary_resp.status_code == 200
    summary = summary_resp.json()
    assert summary["cash_collected_xaf"] == 5000.0
    assert summary["mtn_momo_xaf"] == 3000.0
    assert summary["orange_money_xaf"] == 4000.0
    assert summary["expected_momo_xaf"] == 7000.0
    assert summary["total_revenue_xaf"] == 12000.0
    assert summary["uncollected_cod_xaf"] == 32500.0
    assert summary["paid_parcel_count"] == 3

    # Balanced shift
    balanced_resp = client.post(
        "/api/v1/reconciliation/shifts",
        json={
            "branch_name": "Akwa Hub • Douala",
            "clerk_name": "Alain Mbah",
            "declared_cash_xaf": 5000,
            "declared_momo_xaf": 7000,
            "notes": "Exact match",
        },
    )
    assert balanced_resp.status_code == 201
    balanced = balanced_resp.json()
    assert balanced["shift_code"].startswith("SHF-")
    assert balanced["variance_xaf"] == 0.0
    assert balanced["status"] == "BALANCED"

    # Shortage shift (-1500)
    shortage_resp = client.post(
        "/api/v1/reconciliation/shifts",
        json={
            "branch_name": "Akwa Hub • Douala",
            "clerk_name": "Alain Mbah",
            "declared_cash_xaf": 3500,
            "declared_momo_xaf": 7000,
        },
    )
    assert shortage_resp.status_code == 201
    assert shortage_resp.json()["variance_xaf"] == -1500.0
    assert shortage_resp.json()["status"] == "SHORTAGE"

    # Overage shift (+500)
    overage_resp = client.post(
        "/api/v1/reconciliation/shifts",
        json={
            "branch_name": "Akwa Hub • Douala",
            "clerk_name": "Alain Mbah",
            "declared_cash_xaf": 5500,
            "declared_momo_xaf": 7000,
        },
    )
    assert overage_resp.status_code == 201
    assert overage_resp.json()["variance_xaf"] == 500.0
    assert overage_resp.json()["status"] == "OVERAGE"

    # List shifts newest first
    list_resp = client.get("/api/v1/reconciliation/shifts")
    assert list_resp.status_code == 200
    shifts = list_resp.json()
    assert len(shifts) == 3
    assert shifts[0]["status"] == "OVERAGE"
    assert shifts[1]["status"] == "SHORTAGE"
    assert shifts[2]["status"] == "BALANCED"


def test_ensure_schema_migrations_adds_all_financial_columns():
    legacy_engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    with legacy_engine.begin() as conn:
        conn.execute(
            text(
                "CREATE TABLE trip_manifests (id INTEGER PRIMARY KEY AUTOINCREMENT)"
            )
        )
        conn.execute(
            text(
                "CREATE TABLE parcels (id INTEGER PRIMARY KEY AUTOINCREMENT, tracking_id VARCHAR(30))"
            )
        )

    ensure_schema_migrations(legacy_engine)
    cols = {c["name"] for c in inspect(legacy_engine).get_columns("parcels")}
    for expected in (
        "manifest_id",
        "shipping_fee",
        "cod_amount",
        "payment_timing",
        "payment_method",
        "is_paid",
        "paid_branch",
    ):
        assert expected in cols
