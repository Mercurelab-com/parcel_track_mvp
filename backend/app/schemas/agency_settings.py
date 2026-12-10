import json
from datetime import datetime
from typing import Any, Literal, Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator


class AgencySettingsUpdate(BaseModel):
    """Schema for partial or full updates to agency configuration settings."""

    model_config = ConfigDict(str_strip_whitespace=True)

    agency_name: Optional[str] = Field(
        default=None,
        min_length=1,
        max_length=150,
        description="Display name of the transport agency",
        examples=["ParcelTrack Logistics"],
    )
    avatar_url: Optional[str] = Field(
        default=None,
        max_length=5_000_000,
        description="Agency logo URL or base64 data URI",
    )
    waybill_prefix: Optional[str] = Field(
        default=None,
        min_length=1,
        max_length=10,
        description="Short uppercase prefix for tracking / waybill codes",
        examples=["PT"],
    )
    support_phone: Optional[str] = Field(
        default=None,
        max_length=30,
        description="Customer support telephone / WhatsApp number",
        examples=["+237 677 000 000"],
    )
    language: Optional[Literal["en", "fr"]] = Field(
        default=None,
        description="Default UI language ('en' or 'fr')",
        examples=["en"],
    )
    currency: Optional[str] = Field(
        default=None,
        min_length=1,
        max_length=10,
        description="Operating currency code",
        examples=["XAF"],
    )
    primary_branch: Optional[str] = Field(
        default=None,
        min_length=1,
        max_length=150,
        description="Primary hub or branch label",
        examples=["Akwa Hub • Douala"],
    )
    active_cities: Optional[list[str]] = Field(
        default=None,
        description="List of active cities/branches served by the agency",
        examples=[["Bamenda", "Douala", "Yaoundé", "Bafoussam", "Buea", "Limbe"]],
    )
    enable_cod: Optional[bool] = Field(
        default=None,
        description="Whether Cash-on-Delivery is enabled",
    )
    auto_whatsapp_alerts: Optional[bool] = Field(
        default=None,
        description="Whether automatic WhatsApp alerts are enabled",
    )

    @field_validator("avatar_url", "support_phone", mode="before")
    @classmethod
    def normalize_nullable_string(cls, value: Any) -> Any:
        if value is None:
            return None
        if isinstance(value, str):
            trimmed = value.strip()
            return trimmed if trimmed else None
        return value

    @field_validator("language", mode="before")
    @classmethod
    def normalize_language(cls, value: Any) -> Any:
        if value is None:
            return None
        if isinstance(value, str):
            return value.strip().lower()
        return value

    @field_validator("waybill_prefix", "currency")
    @classmethod
    def normalize_uppercase_code(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        trimmed = value.strip().upper()
        if not trimmed:
            raise ValueError("Value cannot be empty or whitespace only")
        return trimmed

    @field_validator("active_cities", mode="before")
    @classmethod
    def normalize_active_cities(cls, value: Any) -> Any:
        if value is None:
            return None
        if isinstance(value, str):
            raw = value.strip()
            if not raw:
                return []
            if raw.startswith("["):
                try:
                    value = json.loads(raw)
                except json.JSONDecodeError:
                    value = [part.strip() for part in raw.split(",")]
            else:
                value = [part.strip() for part in raw.split(",")]

        if isinstance(value, list):
            cleaned: list[str] = []
            seen: set[str] = set()
            for item in value:
                city = str(item).strip()
                key = city.lower()
                if city and key not in seen:
                    seen.add(key)
                    cleaned.append(city)
            return cleaned
        return value


class AgencySettingsOut(BaseModel):
    """Response schema for agency configuration settings."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    agency_name: str
    avatar_url: Optional[str] = None
    waybill_prefix: str
    support_phone: Optional[str] = None
    language: str
    currency: str
    primary_branch: str
    active_cities: list[str]
    enable_cod: bool
    auto_whatsapp_alerts: bool
    updated_at: datetime

    @field_validator("active_cities", mode="before")
    @classmethod
    def parse_active_cities(cls, value: Any) -> list[str]:
        if value is None:
            return []
        if isinstance(value, str):
            try:
                loaded = json.loads(value)
                if isinstance(loaded, list):
                    return [str(item) for item in loaded]
            except json.JSONDecodeError:
                return [item.strip() for item in value.split(",") if item.strip()]
        if isinstance(value, list):
            return [str(item) for item in value]
        return []
