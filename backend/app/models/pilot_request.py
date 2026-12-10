from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, Integer, String, Text

from app.db.base import Base


def utc_now() -> datetime:
    """Return timezone-aware current UTC datetime."""
    return datetime.now(timezone.utc)


class PilotRequest(Base):
    __tablename__ = "pilot_requests"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    full_name = Column(String(150), nullable=False)
    company_name = Column(String(150), nullable=False)
    whatsapp_phone = Column(String(30), nullable=False)
    product_or_tier = Column(
        String(100),
        default="ParcelTrack",
        server_default="ParcelTrack",
        nullable=False,
    )
    branch_count = Column(String(50), nullable=True)
    notes = Column(Text, nullable=True)
    status = Column(
        String(30),
        default="NEW",
        server_default="NEW",
        index=True,
        nullable=False,
    )
    created_at = Column(
        DateTime(timezone=True),
        default=utc_now,
        index=True,
        nullable=False,
    )
