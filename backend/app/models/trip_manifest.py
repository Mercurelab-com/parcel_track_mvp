from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, Integer, String
from sqlalchemy.orm import relationship

from app.db.base import Base


def utc_now() -> datetime:
    """Return timezone-aware current UTC datetime."""
    return datetime.now(timezone.utc)


class TripManifest(Base):
    __tablename__ = "trip_manifests"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    manifest_code = Column(String(30), unique=True, index=True, nullable=False)
    origin_city = Column(String(100), nullable=False)
    destination_city = Column(String(100), nullable=False)
    vehicle_plate = Column(String(40), nullable=False)
    driver_name = Column(String(120), nullable=False)
    driver_phone = Column(String(30), nullable=True)
    departure_time = Column(String(60), nullable=True)
    status = Column(
        String(20),
        default="LOADING",
        server_default="LOADING",
        index=True,
        nullable=False,
    )
    created_at = Column(
        DateTime(timezone=True),
        default=utc_now,
        index=True,
        nullable=False,
    )

    # One-to-many relationship: One bus/trip manifest carries many parcels
    parcels = relationship(
        "Parcel",
        back_populates="manifest",
        order_by="Parcel.created_at.desc()",
    )
