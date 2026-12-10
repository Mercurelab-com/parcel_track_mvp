from datetime import datetime
from enum import Enum
from typing import Any, Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator


class ParcelStatus(str, Enum):
    """Allowed parcel lifecycle states."""

    REGISTERED = "REGISTERED"
    IN_TRANSIT = "IN_TRANSIT"
    ARRIVED = "ARRIVED"
    COLLECTED = "COLLECTED"


class PaymentTiming(str, Enum):
    """When shipping / parcel fees are paid."""

    PAID_AT_ORIGIN = "PAID_AT_ORIGIN"
    PAY_ON_COLLECTION = "PAY_ON_COLLECTION"


class PaymentMethod(str, Enum):
    """Accepted branch payment channels."""

    CASH = "CASH"
    MTN_MOMO = "MTN_MOMO"
    ORANGE_MONEY = "ORANGE_MONEY"
    UNPAID = "UNPAID"


class ParcelCreate(BaseModel):
    """Schema for registering a new parcel at an agency desk."""

    model_config = ConfigDict(str_strip_whitespace=True)

    sender_name: str = Field(
        ...,
        min_length=1,
        max_length=100,
        description="Full name of the sender",
        examples=["John Doe"],
    )
    sender_phone: str = Field(
        ...,
        min_length=1,
        max_length=20,
        description="Contact telephone number of the sender",
        examples=["677123456"],
    )
    recipient_name: str = Field(
        ...,
        min_length=1,
        max_length=100,
        description="Full name of the recipient",
        examples=["Mary Jane"],
    )
    recipient_phone: str = Field(
        ...,
        min_length=1,
        max_length=20,
        description="Contact telephone number of the recipient",
        examples=["690123456"],
    )
    origin: str = Field(
        ...,
        min_length=1,
        max_length=50,
        description="Origin branch / city",
        examples=["Douala"],
    )
    destination: str = Field(
        ...,
        min_length=1,
        max_length=50,
        description="Destination branch / city",
        examples=["Bamenda"],
    )
    description: str = Field(
        ...,
        min_length=1,
        max_length=255,
        description="Brief description of package contents",
        examples=["Box of clothes"],
    )

    # Financial & payment tracking (all optional/defaulted for backwards compatibility)
    shipping_fee: float = Field(
        default=0.0,
        ge=0.0,
        description="Shipping fee in XAF",
        examples=[3000.0],
    )
    cod_amount: float = Field(
        default=0.0,
        ge=0.0,
        description="Merchant product value to collect on delivery in XAF",
        examples=[15000.0],
    )
    payment_timing: PaymentTiming = Field(
        default=PaymentTiming.PAID_AT_ORIGIN,
        description="PAID_AT_ORIGIN or PAY_ON_COLLECTION",
        examples=["PAID_AT_ORIGIN"],
    )
    payment_method: PaymentMethod = Field(
        default=PaymentMethod.CASH,
        description="CASH, MTN_MOMO, ORANGE_MONEY, or UNPAID",
        examples=["CASH"],
    )
    is_paid: Optional[bool] = Field(
        default=None,
        description="Whether shipping payment has been collected (auto-derived if omitted)",
    )
    paid_branch: Optional[str] = Field(
        default=None,
        max_length=150,
        description="Branch where payment was collected",
        examples=["Akwa Hub • Douala"],
    )

    @field_validator("shipping_fee", "cod_amount", mode="before")
    @classmethod
    def default_numeric_amounts(cls, value: Any) -> Any:
        if value is None or value == "":
            return 0.0
        return value

    @field_validator("payment_timing", mode="before")
    @classmethod
    def normalize_payment_timing(cls, value: Any) -> Any:
        if value is None or (isinstance(value, str) and not value.strip()):
            return PaymentTiming.PAID_AT_ORIGIN
        if isinstance(value, str):
            return value.strip().upper()
        return value

    @field_validator("payment_method", mode="before")
    @classmethod
    def normalize_payment_method(cls, value: Any) -> Any:
        if value is None or (isinstance(value, str) and not value.strip()):
            return PaymentMethod.CASH
        if isinstance(value, str):
            return value.strip().upper()
        return value

    @field_validator("paid_branch", mode="before")
    @classmethod
    def normalize_paid_branch(cls, value: Any) -> Any:
        if value is None:
            return None
        if isinstance(value, str):
            trimmed = value.strip()
            return trimmed if trimmed else None
        return value


class ParcelUpdate(BaseModel):
    """Schema for partial updates to parcel metadata and payment settlement."""

    model_config = ConfigDict(str_strip_whitespace=True)

    description: Optional[str] = Field(default=None, min_length=1, max_length=255)
    shipping_fee: Optional[float] = Field(default=None, ge=0.0)
    cod_amount: Optional[float] = Field(default=None, ge=0.0)
    payment_timing: Optional[PaymentTiming] = Field(default=None)
    payment_method: Optional[PaymentMethod] = Field(default=None)
    is_paid: Optional[bool] = Field(default=None)
    paid_branch: Optional[str] = Field(default=None, max_length=150)

    @field_validator("payment_timing", "payment_method", mode="before")
    @classmethod
    def normalize_upper_enum(cls, value: Any) -> Any:
        if value is None:
            return None
        if isinstance(value, str):
            trimmed = value.strip().upper()
            return trimmed if trimmed else None
        return value

    @field_validator("paid_branch", mode="before")
    @classmethod
    def normalize_paid_branch(cls, value: Any) -> Any:
        if value is None:
            return None
        if isinstance(value, str):
            trimmed = value.strip()
            return trimmed if trimmed else None
        return value


class ParcelStatusUpdate(BaseModel):
    """Schema for updating a parcel's status and appending an audit note."""

    model_config = ConfigDict(str_strip_whitespace=True)

    status: ParcelStatus = Field(
        ...,
        description="Target lifecycle status (REGISTERED, IN_TRANSIT, ARRIVED, COLLECTED)",
        examples=["IN_TRANSIT"],
    )
    note: Optional[str] = Field(
        default=None,
        max_length=250,
        description="Optional operational note explaining the transition",
        examples=["Parcel dispatched on morning coach from Douala"],
    )
    # Optional payment settlement fields during destination collection
    payment_method: Optional[PaymentMethod] = Field(default=None)
    is_paid: Optional[bool] = Field(default=None)
    paid_branch: Optional[str] = Field(default=None, max_length=150)

    @field_validator("note")
    @classmethod
    def validate_note(cls, v: Optional[str]) -> Optional[str]:
        if v is not None:
            trimmed = v.strip()
            if len(trimmed) == 0:
                raise ValueError("Note cannot be empty or whitespace only")
            return trimmed
        return None

    @field_validator("payment_method", mode="before")
    @classmethod
    def normalize_payment_method(cls, value: Any) -> Any:
        if value is None:
            return None
        if isinstance(value, str):
            trimmed = value.strip().upper()
            return trimmed if trimmed else None
        return value

    @field_validator("paid_branch", mode="before")
    @classmethod
    def normalize_paid_branch(cls, value: Any) -> Any:
        if value is None:
            return None
        if isinstance(value, str):
            trimmed = value.strip()
            return trimmed if trimmed else None
        return value


class StatusHistoryResponse(BaseModel):
    """Schema for a milestone record in the parcel status audit trail."""

    model_config = ConfigDict(from_attributes=True)

    id: Optional[int] = None
    parcel_id: Optional[int] = None
    status: str
    note: Optional[str] = None
    timestamp: datetime


class ParcelResponse(BaseModel):
    """Agency-facing full parcel schema (includes contact details, financials, and internal ID)."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    tracking_id: str
    sender_name: str
    sender_phone: str
    recipient_name: str
    recipient_phone: str
    origin: str
    destination: str
    description: str
    status: str
    manifest_id: Optional[int] = None
    shipping_fee: float = 0.0
    cod_amount: float = 0.0
    payment_timing: str = "PAID_AT_ORIGIN"
    payment_method: str = "CASH"
    is_paid: bool = True
    paid_branch: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    status_history: list[StatusHistoryResponse] = []


# Alias matching ParcelOut naming convention
ParcelOut = ParcelResponse


class ParcelTrackingResponse(BaseModel):
    """Public customer-facing tracking response.

    Strict privacy safeguard: NEVER includes sender_name, sender_phone,
    recipient_name, recipient_phone, or internal database ID.
    """

    model_config = ConfigDict(from_attributes=True)

    tracking_id: str
    origin: str
    destination: str
    description: str
    status: str
    created_at: datetime
    updated_at: datetime
    status_history: list[StatusHistoryResponse] = []


class DashboardStatsResponse(BaseModel):
    """Aggregated status counts for the agency overview dashboard."""

    total: int
    registered: int
    in_transit: int
    arrived: int
    collected: int
