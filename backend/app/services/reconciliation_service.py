import secrets
from datetime import datetime, timezone
from typing import Optional
from sqlalchemy.orm import Session

from app.models.agency_settings import DEFAULT_PRIMARY_BRANCH
from app.models.parcel import Parcel
from app.models.shift_reconciliation import ShiftReconciliation
from app.schemas.reconciliation import (
    ReconciliationSummaryOut,
    ShiftReconciliationCreate,
)
from app.services.agency_settings_service import get_or_create_agency_settings


def utc_now() -> datetime:
    """Return timezone-aware current UTC datetime."""
    return datetime.now(timezone.utc)


def _to_utc_date(dt: Optional[datetime]):
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.date()
    return dt.astimezone(timezone.utc).date()


def _branch_matches(parcel_branch: Optional[str], requested_branch: str) -> bool:
    """Flexible branch matcher supporting hub labels like 'Akwa Hub • Douala' vs 'Douala'."""
    if not parcel_branch:
        return True
    p_norm = parcel_branch.strip().lower()
    r_norm = requested_branch.strip().lower()
    if p_norm == r_norm or p_norm in r_norm or r_norm in p_norm:
        return True
    r_tokens = [tok.strip() for tok in r_norm.split("•") if tok.strip()]
    p_tokens = [tok.strip() for tok in p_norm.split("•") if tok.strip()]
    return any(rt == pt for rt in r_tokens for pt in p_tokens)


def generate_shift_code() -> str:
    """Generate a shift code in the format SHF-{YEAR}-{HEX4}."""
    year = utc_now().year
    suffix = secrets.token_hex(2).upper()
    return f"SHF-{year}-{suffix}"


def generate_unique_shift_code(db: Session, max_retries: int = 10) -> str:
    """Generate a unique shift code checked against existing shift records."""
    for _ in range(max_retries):
        candidate = generate_shift_code()
        exists = (
            db.query(ShiftReconciliation.id)
            .filter(ShiftReconciliation.shift_code == candidate)
            .first()
            is not None
        )
        if not exists:
            return candidate
    raise RuntimeError("Failed to generate a unique shift code after retries.")


def get_reconciliation_summary(
    db: Session,
    branch_name: Optional[str] = None,
) -> ReconciliationSummaryOut:
    """Calculate today's live financial totals for the active branch.

    - Cash / MTN MoMo / Orange Money totals include paid amounts collected today
      (UTC date matching created_at or updated_at).
    - Uncollected CoD reflects all outstanding CoD and unpaid Pay-on-Collection
      balances across active parcels not yet settled.
    """
    now = utc_now()
    today_utc = now.date()

    explicit_branch = branch_name.strip() if isinstance(branch_name, str) and branch_name.strip() else None
    if explicit_branch:
        active_branch = explicit_branch
    else:
        agency_settings = get_or_create_agency_settings(db)
        active_branch = agency_settings.primary_branch or DEFAULT_PRIMARY_BRANCH

    parcels = db.query(Parcel).all()

    cash_collected = 0.0
    mtn_momo = 0.0
    orange_money = 0.0
    uncollected_cod = 0.0
    paid_parcel_count = 0

    for parcel in parcels:
        shipping_fee = float(parcel.shipping_fee or 0.0)
        cod_amount = float(parcel.cod_amount or 0.0)
        payment_timing = (parcel.payment_timing or "PAID_AT_ORIGIN").upper()
        payment_method = (parcel.payment_method or "CASH").upper()
        is_paid = bool(parcel.is_paid)
        parcel_status = (parcel.status or "REGISTERED").upper()

        # Outstanding uncollected CoD / Pay-on-Collection exposure
        if not is_paid:
            uncollected_cod += shipping_fee + cod_amount
        elif cod_amount > 0.0 and parcel_status != "COLLECTED":
            # Shipping was paid at origin, but merchant CoD is still pending delivery
            uncollected_cod += cod_amount

        # Today's collected revenue (only paid parcels settled today)
        if not is_paid or payment_method == "UNPAID":
            continue

        activity_today = (
            _to_utc_date(parcel.created_at) == today_utc
            or _to_utc_date(parcel.updated_at) == today_utc
        )
        if not activity_today:
            continue

        if explicit_branch and not _branch_matches(parcel.paid_branch, explicit_branch):
            continue

        if parcel_status == "COLLECTED" or payment_timing == "PAY_ON_COLLECTION":
            collected_amount = shipping_fee + cod_amount
        else:
            collected_amount = shipping_fee

        paid_parcel_count += 1
        if payment_method == "CASH":
            cash_collected += collected_amount
        elif payment_method == "MTN_MOMO":
            mtn_momo += collected_amount
        elif payment_method == "ORANGE_MONEY":
            orange_money += collected_amount

    expected_momo = round(mtn_momo + orange_money, 2)
    cash_collected = round(cash_collected, 2)
    mtn_momo = round(mtn_momo, 2)
    orange_money = round(orange_money, 2)
    total_revenue = round(cash_collected + expected_momo, 2)
    uncollected_cod = round(uncollected_cod, 2)

    return ReconciliationSummaryOut(
        branch_name=active_branch,
        date_utc=today_utc.isoformat(),
        total_revenue_xaf=total_revenue,
        cash_collected_xaf=cash_collected,
        mtn_momo_xaf=mtn_momo,
        orange_money_xaf=orange_money,
        expected_momo_xaf=expected_momo,
        uncollected_cod_xaf=uncollected_cod,
        paid_parcel_count=paid_parcel_count,
    )


def list_shift_reconciliations(db: Session) -> list[ShiftReconciliation]:
    """List all closed shift reconciliation audit records ordered newest first."""
    return (
        db.query(ShiftReconciliation)
        .order_by(ShiftReconciliation.closed_at.desc(), ShiftReconciliation.id.desc())
        .all()
    )


def close_shift_reconciliation(
    db: Session,
    shift_in: ShiftReconciliationCreate,
) -> ShiftReconciliation:
    """Compute live expected totals, compare against clerk's declared counts,
    compute variance & status, and persist an immutable shift audit record.
    """
    summary = get_reconciliation_summary(db)

    expected_cash = float(summary.cash_collected_xaf)
    expected_momo = float(summary.expected_momo_xaf)
    declared_cash = round(float(shift_in.declared_cash_xaf), 2)
    declared_momo = round(float(shift_in.declared_momo_xaf), 2)

    variance = round(
        (declared_cash + declared_momo) - (expected_cash + expected_momo),
        2,
    )

    if abs(variance) < 0.01:
        variance = 0.0
        shift_status = "BALANCED"
    elif variance < 0:
        shift_status = "SHORTAGE"
    else:
        shift_status = "OVERAGE"

    shift_record = ShiftReconciliation(
        shift_code=generate_unique_shift_code(db),
        branch_name=shift_in.branch_name,
        clerk_name=shift_in.clerk_name,
        expected_cash_xaf=expected_cash,
        expected_momo_xaf=expected_momo,
        declared_cash_xaf=declared_cash,
        declared_momo_xaf=declared_momo,
        variance_xaf=variance,
        notes=shift_in.notes,
        status=shift_status,
        closed_at=utc_now(),
    )

    try:
        db.add(shift_record)
        db.commit()
        db.refresh(shift_record)
        return shift_record
    except Exception:
        db.rollback()
        raise
