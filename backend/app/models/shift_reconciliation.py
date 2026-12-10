from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, Float, Integer, String, Text

from app.db.base import Base


def utc_now() -> datetime:
    """Return timezone-aware current UTC datetime."""
    return datetime.now(timezone.utc)


class ShiftReconciliation(Base):
    __tablename__ = "shift_reconciliations"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    shift_code = Column(String(30), unique=True, index=True, nullable=False)
    branch_name = Column(String(150), index=True, nullable=False)
    clerk_name = Column(String(120), nullable=False)
    expected_cash_xaf = Column(Float, default=0.0, server_default="0.0", nullable=False)
    expected_momo_xaf = Column(Float, default=0.0, server_default="0.0", nullable=False)
    declared_cash_xaf = Column(Float, nullable=False)
    declared_momo_xaf = Column(Float, nullable=False)
    variance_xaf = Column(Float, default=0.0, server_default="0.0", nullable=False)
    notes = Column(Text, nullable=True)
    status = Column(
        String(20),
        default="BALANCED",
        server_default="BALANCED",
        index=True,
        nullable=False,
    )
    closed_at = Column(
        DateTime(timezone=True),
        default=utc_now,
        index=True,
        nullable=False,
    )
