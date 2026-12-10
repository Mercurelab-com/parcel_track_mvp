from datetime import datetime
from enum import Enum
from typing import Any, Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


class ManifestStatus(str, Enum):
    """Allowed bus/trip manifest lifecycle states."""

    LOADING = "LOADING"
    IN_TRANSIT = "IN_TRANSIT"
    ARRIVED = "ARRIVED"


class ManifestParcelOut(BaseModel):
    """Compact parcel summary returned inside a trip manifest payload."""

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


class TripManifestCreate(BaseModel):
    """Schema for creating a bus/trip manifest and attaching REGISTERED parcels."""

    model_config = ConfigDict(str_strip_whitespace=True)

    origin_city: str = Field(
        ...,
        min_length=1,
        max_length=100,
        description="Origin hub / city for the bus trip",
        examples=["Douala"],
    )
    destination_city: str = Field(
        ...,
        min_length=1,
        max_length=100,
        description="Destination hub / city for the bus trip",
        examples=["Bamenda"],
    )
    vehicle_plate: str = Field(
        ...,
        min_length=1,
        max_length=40,
        description="Bus or vehicle registration plate",
        examples=["LT-492-AB"],
    )
    driver_name: str = Field(
        ...,
        min_length=1,
        max_length=120,
        description="Full name of the bus driver",
        examples=["Emmanuel Tabi"],
    )
    driver_phone: Optional[str] = Field(
        default=None,
        max_length=30,
        description="Optional contact telephone number for the driver",
        examples=["+237 677 889 900"],
    )
    departure_time: Optional[str] = Field(
        default=None,
        max_length=60,
        description="Optional scheduled departure time (ISO datetime or human string)",
        examples=["2026-12-10T08:30:00Z"],
    )
    parcel_ids: list[int] = Field(
        default_factory=list,
        description="List of REGISTERED parcel IDs to attach to this manifest",
        examples=[[1, 2, 3]],
    )

    @field_validator("origin_city", "destination_city", "driver_name")
    @classmethod
    def validate_non_empty(cls, value: str) -> str:
        trimmed = value.strip()
        if not trimmed:
            raise ValueError("Field cannot be empty or whitespace only")
        return trimmed

    @field_validator("vehicle_plate")
    @classmethod
    def normalize_vehicle_plate(cls, value: str) -> str:
        trimmed = value.strip().upper()
        if not trimmed:
            raise ValueError("Vehicle plate cannot be empty or whitespace only")
        return trimmed

    @field_validator("driver_phone", mode="before")
    @classmethod
    def normalize_driver_phone(cls, value: Any) -> Any:
        if value is None:
            return None
        if isinstance(value, str):
            trimmed = value.strip()
            return trimmed if trimmed else None
        return value

    @field_validator("departure_time", mode="before")
    @classmethod
    def normalize_departure_time(cls, value: Any) -> Any:
        if value is None:
            return None
        if isinstance(value, datetime):
            return value.isoformat()
        if isinstance(value, str):
            trimmed = value.strip()
            return trimmed if trimmed else None
        return str(value)

    @field_validator("parcel_ids")
    @classmethod
    def deduplicate_parcel_ids(cls, value: list[int]) -> list[int]:
        seen: set[int] = set()
        deduped: list[int] = []
        for pid in value:
            if pid not in seen:
                seen.add(pid)
                deduped.append(pid)
        return deduped


class TripManifestOut(BaseModel):
    """Response schema for a bus/trip manifest including parcel count and list."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    manifest_code: str
    origin_city: str
    destination_city: str
    vehicle_plate: str
    driver_name: str
    driver_phone: Optional[str] = None
    departure_time: Optional[str] = None
    status: str
    created_at: datetime
    parcel_count: int = 0
    parcels: list[ManifestParcelOut] = []

    @model_validator(mode="after")
    def compute_parcel_count(self) -> "TripManifestOut":
        self.parcel_count = len(self.parcels)
        return self
