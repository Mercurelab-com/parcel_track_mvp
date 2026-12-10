from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, Integer, String, Text

from app.db.base import Base


def utc_now() -> datetime:
    """Return timezone-aware current UTC datetime."""
    return datetime.now(timezone.utc)


class SupportTicket(Base):
    __tablename__ = "support_tickets"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    agency_name = Column(String(150), nullable=False)
    branch_name = Column(String(150), nullable=True)
    category = Column(
        String(80),
        default="General",
        server_default="General",
        nullable=False,
    )
    subject = Column(String(200), nullable=False)
    message = Column(Text, nullable=False)
    contact_phone = Column(String(30), nullable=True)
    status = Column(
        String(30),
        default="OPEN",
        server_default="OPEN",
        index=True,
        nullable=False,
    )
    created_at = Column(
        DateTime(timezone=True),
        default=utc_now,
        index=True,
        nullable=False,
    )
