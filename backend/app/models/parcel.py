from datetime import datetime, timezone
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String
from sqlalchemy.orm import relationship
from sqlalchemy.sql import true

from app.db.base import Base


def utc_now() -> datetime:
    """Return timezone-aware current UTC datetime."""
    return datetime.now(timezone.utc)


class Parcel(Base):
    __tablename__ = "parcels"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    tracking_id = Column(String(30), unique=True, index=True, nullable=False)
    sender_name = Column(String(100), nullable=False)
    sender_phone = Column(String(20), nullable=False)
    recipient_name = Column(String(100), nullable=False)
    recipient_phone = Column(String(20), nullable=False)
    origin = Column(String(50), nullable=False)
    destination = Column(String(50), nullable=False)
    description = Column(String(255), nullable=False)
    status = Column(String(20), default="REGISTERED", index=True, nullable=False)
    manifest_id = Column(
        Integer,
        ForeignKey("trip_manifests.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )

    # Financial & Payment Tracking (XAF)
    shipping_fee = Column(Float, default=0.0, server_default="0.0", nullable=False)
    cod_amount = Column(Float, default=0.0, server_default="0.0", nullable=False)
    payment_timing = Column(
        String(30),
        default="PAID_AT_ORIGIN",
        server_default="PAID_AT_ORIGIN",
        nullable=False,
    )
    payment_method = Column(
        String(30),
        default="CASH",
        server_default="CASH",
        index=True,
        nullable=False,
    )
    is_paid = Column(
        Boolean,
        default=True,
        server_default=true(),
        index=True,
        nullable=False,
    )
    paid_branch = Column(String(150), nullable=True, index=True)

    created_at = Column(DateTime, default=utc_now, nullable=False)
    updated_at = Column(
        DateTime,
        default=utc_now,
        onupdate=utc_now,
        nullable=False,
    )

    # Optional parent bus/trip manifest
    manifest = relationship("TripManifest", back_populates="parcels")

    # One-to-many relationship: One parcel has many status history records
    status_history = relationship(
        "ParcelStatusHistory",
        back_populates="parcel",
        cascade="all, delete-orphan",
        order_by="ParcelStatusHistory.timestamp.asc()",
    )
