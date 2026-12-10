from datetime import datetime
from typing import Any, Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator


class SupportTicketCreate(BaseModel):
    """Schema for agency support ticket submissions."""

    model_config = ConfigDict(str_strip_whitespace=True)

    agency_name: Optional[str] = Field(
        default=None,
        max_length=150,
        description="Name of the agency submitting the ticket",
        examples=["ParcelTrack Logistics"],
    )
    branch_name: Optional[str] = Field(
        default=None,
        max_length=150,
        description="Branch or hub submitting the ticket",
        examples=["Akwa Hub • Douala"],
    )
    category: str = Field(
        default="General",
        min_length=1,
        max_length=80,
        description="Support issue category",
        examples=["Technical Issue"],
    )
    subject: str = Field(
        ...,
        min_length=1,
        max_length=200,
        description="Short summary of the support request",
        examples=["Printer unable to print waybill"],
    )
    message: str = Field(
        ...,
        min_length=1,
        max_length=4000,
        description="Detailed description of the support request",
        examples=["Thermal receipt printer disconnected at desk 2."],
    )
    contact_phone: Optional[str] = Field(
        default=None,
        max_length=30,
        description="Contact phone / WhatsApp number for follow-up",
        examples=["+237 677 123 456"],
    )

    @field_validator("agency_name", "branch_name", "contact_phone", mode="before")
    @classmethod
    def normalize_optional_strings(cls, value: Any) -> Any:
        if value is None:
            return None
        if isinstance(value, str):
            trimmed = value.strip()
            return trimmed if trimmed else None
        return value

    @field_validator("category", mode="before")
    @classmethod
    def default_category(cls, value: Any) -> Any:
        if value is None:
            return "General"
        if isinstance(value, str) and not value.strip():
            return "General"
        return value

    @field_validator("subject", "message")
    @classmethod
    def validate_non_empty_required(cls, value: str) -> str:
        trimmed = value.strip()
        if not trimmed:
            raise ValueError("Field cannot be empty or whitespace only")
        return trimmed


class SupportTicketOut(BaseModel):
    """Response schema for a persisted support ticket."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    agency_name: str
    branch_name: Optional[str] = None
    category: str
    subject: str
    message: str
    contact_phone: Optional[str] = None
    status: str
    created_at: datetime
