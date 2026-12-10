from datetime import datetime, timezone
from sqlalchemy import Boolean, Column, DateTime, Integer, JSON, String, Text
from sqlalchemy.sql import true

from app.db.base import Base

DEFAULT_AGENCY_NAME = "ParcelTrack Logistics"
DEFAULT_WAYBILL_PREFIX = "PT"
DEFAULT_LANGUAGE = "en"
DEFAULT_CURRENCY = "XAF"
DEFAULT_PRIMARY_BRANCH = "Akwa Hub • Douala"
DEFAULT_ACTIVE_CITIES: list[str] = [
    "Bamenda",
    "Douala",
    "Yaoundé",
    "Bafoussam",
    "Buea",
    "Limbe",
]


def utc_now() -> datetime:
    """Return timezone-aware current UTC datetime."""
    return datetime.now(timezone.utc)


def default_active_cities() -> list[str]:
    """Return a fresh copy of the default active cities list."""
    return list(DEFAULT_ACTIVE_CITIES)


class AgencySettings(Base):
    __tablename__ = "agency_settings"

    id = Column(Integer, primary_key=True, index=True, default=1)
    agency_name = Column(
        String(150),
        default=DEFAULT_AGENCY_NAME,
        server_default=DEFAULT_AGENCY_NAME,
        nullable=False,
    )
    avatar_url = Column(Text, nullable=True)
    waybill_prefix = Column(
        String(10),
        default=DEFAULT_WAYBILL_PREFIX,
        server_default=DEFAULT_WAYBILL_PREFIX,
        nullable=False,
    )
    support_phone = Column(String(30), nullable=True)
    language = Column(
        String(10),
        default=DEFAULT_LANGUAGE,
        server_default=DEFAULT_LANGUAGE,
        nullable=False,
    )
    currency = Column(
        String(10),
        default=DEFAULT_CURRENCY,
        server_default=DEFAULT_CURRENCY,
        nullable=False,
    )
    primary_branch = Column(
        String(150),
        default=DEFAULT_PRIMARY_BRANCH,
        server_default=DEFAULT_PRIMARY_BRANCH,
        nullable=False,
    )
    active_cities = Column(
        JSON,
        default=default_active_cities,
        nullable=False,
    )
    enable_cod = Column(
        Boolean,
        default=True,
        server_default=true(),
        nullable=False,
    )
    auto_whatsapp_alerts = Column(
        Boolean,
        default=True,
        server_default=true(),
        nullable=False,
    )
    updated_at = Column(
        DateTime(timezone=True),
        default=utc_now,
        onupdate=utc_now,
        nullable=False,
    )
