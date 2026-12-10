from typing import Optional
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.schemas.reconciliation import (
    ReconciliationSummaryOut,
    ShiftReconciliationCreate,
    ShiftReconciliationOut,
)
from app.services import reconciliation_service

router = APIRouter(prefix="/reconciliation", tags=["Cash Reconciliation"])


@router.get(
    "/summary",
    response_model=ReconciliationSummaryOut,
    summary="Get today's live branch cash reconciliation summary",
)
def get_reconciliation_summary(
    branch_name: Optional[str] = Query(
        default=None,
        description="Optional branch/hub filter; defaults to active AgencySettings primary branch",
    ),
    db: Session = Depends(get_db),
):
    """Calculate today's live expected totals (Cash, MTN MoMo, Orange Money,
    uncollected CoD, and paid parcel count) for the active branch.
    """
    return reconciliation_service.get_reconciliation_summary(
        db, branch_name=branch_name
    )


@router.get(
    "/shifts",
    response_model=list[ShiftReconciliationOut],
    summary="List closed shift reconciliation records",
)
def list_shift_reconciliations(db: Session = Depends(get_db)):
    """Return all immutable closed shift reconciliation audit records ordered newest first."""
    return reconciliation_service.list_shift_reconciliations(db)


@router.post(
    "/shifts",
    response_model=ShiftReconciliationOut,
    status_code=status.HTTP_201_CREATED,
    summary="Close a daily shift and record variance audit",
)
def close_shift_reconciliation(
    payload: ShiftReconciliationCreate,
    db: Session = Depends(get_db),
):
    """Compute today's live expected Cash and MoMo totals, compare against the
    clerk's declared counts, determine BALANCED / SHORTAGE / OVERAGE status,
    and persist an immutable shift audit record.
    """
    return reconciliation_service.close_shift_reconciliation(db, payload)
