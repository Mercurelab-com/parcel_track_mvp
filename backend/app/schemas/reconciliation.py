from datetime import datetime
from enum import Enum
from typing import Any, Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator


class ReconciliationStatus(str, Enum):
    """Audit outcome of a closed branch shift reconciliation."""

    BALANCED = "BALANCED"
    SHORTAGE = "SHORTAGE"
    OVERAGE = "OVERAGE"


class ReconciliationSummaryOut(BaseModel):
    """Today's live financial totals for the active branch."""

    branch_name: str
    date_utc: str
    total_revenue_xaf: float = 0.0
    cash_collected_xaf: float = 0.0
    mtn_momo_xaf: float = 0.0
    orange_money_xaf: float = 0.0
    expected_momo_xaf: float = 0.0
    uncollected_cod_xaf: float = 0.0
    paid_parcel_count: int = 0


class ShiftReconciliationCreate(BaseModel):
    """Payload to close a daily desk shift and create an immutable audit record."""

    model_config = ConfigDict(str_strip_whitespace=True)

    branch_name: str = Field(
        ...,
        min_length=1,
        max_length=150,
        description="Branch / hub name closing the shift",
        examples=["Akwa Hub • Douala"],
    )
    clerk_name: str = Field(
        ...,
        min_length=1,
        max_length=120,
        description="Name of the desk clerk signing off the shift",
        examples=["Alain Mbah"],
    )
    declared_cash_xaf: float = Field(
        ...,
        ge=0.0,
        description="Physical cash counted in drawer (XAF)",
        examples=[45000.0],
    )
    declared_momo_xaf: float = Field(
        ...,
        ge=0.0,
        description="Combined MTN MoMo + Orange Money balance verified (XAF)",
        examples=[22000.0],
    )
    notes: Optional[str] = Field(
        default=None,
        max_length=2000,
        description="Optional clerk notes explaining any variance or handover remarks",
        examples=["Counted and sealed in evening cash envelope."],
    )

    @field_validator("branch_name", "clerk_name")
    @classmethod
    def validate_non_empty(cls, value: str) -> str:
        trimmed = value.strip()
        if not trimmed:
            raise ValueError("Field cannot be empty or whitespace only")
        return trimmed

    @field_validator("notes", mode="before")
    @classmethod
    def normalize_notes(cls, value: Any) -> Any:
        if value is None:
            return None
        if isinstance(value, str):
            trimmed = value.strip()
            return trimmed if trimmed else None
        return value


class ShiftReconciliationOut(BaseModel):
    """Immutable closed shift reconciliation audit record."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    shift_code: str
    branch_name: str
    clerk_name: str
    expected_cash_xaf: float
    expected_momo_xaf: float
    declared_cash_xaf: float
    declared_momo_xaf: float
    variance_xaf: float
    notes: Optional[str] = None
    status: str
    closed_at: datetime
