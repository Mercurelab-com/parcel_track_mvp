from datetime import datetime
from typing import Any, Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator


class PilotRequestCreate(BaseModel):
    """Schema for public pilot-request lead submissions."""

    model_config = ConfigDict(str_strip_whitespace=True)

    full_name: str = Field(
        ...,
        min_length=1,
        max_length=150,
        description="Full name of the contact person",
        examples=["Jean-Paul Ndong"],
    )
    company_name: str = Field(
        ...,
        min_length=1,
        max_length=150,
        description="Name of the transport agency or company",
        examples=["Amour Mezam Express"],
    )
    whatsapp_phone: str = Field(
        ...,
        min_length=1,
        max_length=30,
        description="WhatsApp or mobile phone number",
        examples=["+237 677 123 456"],
    )
    product_or_tier: str = Field(
        default="ParcelTrack",
        min_length=1,
        max_length=100,
        description="Requested product or service tier",
        examples=["ParcelTrack"],
    )
    branch_count: Optional[str] = Field(
        default=None,
        max_length=50,
        description="Optional number of agency branches",
        examples=["3-5"],
    )
    notes: Optional[str] = Field(
        default=None,
        max_length=2000,
        description="Optional additional details or requirements",
        examples=["Interested in Douala-Bamenda corridor deployment."],
    )

    @field_validator("full_name", "company_name", "whatsapp_phone")
    @classmethod
    def validate_non_empty_required(cls, value: str) -> str:
        trimmed = value.strip()
        if not trimmed:
            raise ValueError("Field cannot be empty or whitespace only")
        return trimmed

    @field_validator("product_or_tier", mode="before")
    @classmethod
    def default_product_or_tier(cls, value: Any) -> Any:
        if value is None:
            return "ParcelTrack"
        if isinstance(value, str) and not value.strip():
            return "ParcelTrack"
        return value

    @field_validator("branch_count", mode="before")
    @classmethod
    def normalize_branch_count(cls, value: Any) -> Optional[str]:
        if value is None:
            return None
        if isinstance(value, bool):
            return value
        if isinstance(value, (int, float)):
            return str(value)
        if isinstance(value, str):
            trimmed = value.strip()
            return trimmed if trimmed else None
        return value

    @field_validator("notes", mode="before")
    @classmethod
    def normalize_notes(cls, value: Any) -> Optional[str]:
        if value is None:
            return None
        if isinstance(value, str):
            trimmed = value.strip()
            return trimmed if trimmed else None
        return value


class PilotRequestOut(BaseModel):
    """Response schema for a created or retrieved pilot request."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    full_name: str
    company_name: str
    whatsapp_phone: str
    product_or_tier: str
    branch_count: Optional[str] = None
    notes: Optional[str] = None
    status: str
    created_at: datetime
