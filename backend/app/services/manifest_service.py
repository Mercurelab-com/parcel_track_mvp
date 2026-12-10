import secrets
from datetime import datetime, timezone
from typing import Optional
from sqlalchemy.orm import Session, selectinload

from app.models.parcel import Parcel
from app.models.parcel_status_history import ParcelStatusHistory
from app.models.trip_manifest import TripManifest
from app.schemas.trip_manifest import TripManifestCreate


def utc_now() -> datetime:
    """Return timezone-aware current UTC datetime."""
    return datetime.now(timezone.utc)


class ManifestNotFoundError(Exception):
    """Raised when a trip manifest cannot be found by ID."""

    pass


class ManifestValidationError(Exception):
    """Raised when manifest creation references invalid or ineligible parcels."""

    pass


class InvalidManifestTransitionError(Exception):
    """Raised when a manifest lifecycle transition is not permitted."""

    pass


def generate_manifest_code() -> str:
    """Generate a manifest code in the format MAN-{YEAR}-{HEX4}."""
    year = utc_now().year
    suffix = secrets.token_hex(2).upper()
    return f"MAN-{year}-{suffix}"


def generate_unique_manifest_code(db: Session, max_retries: int = 10) -> str:
    """Generate a unique manifest code verified against existing rows."""
    for _ in range(max_retries):
        candidate = generate_manifest_code()
        exists = (
            db.query(TripManifest.id)
            .filter(TripManifest.manifest_code == candidate)
            .first()
            is not None
        )
        if not exists:
            return candidate
    raise RuntimeError("Failed to generate a unique manifest code after retries.")


def _get_manifest_with_parcels(db: Session, manifest_id: int) -> Optional[TripManifest]:
    return (
        db.query(TripManifest)
        .options(selectinload(TripManifest.parcels))
        .filter(TripManifest.id == manifest_id)
        .first()
    )


def list_manifests(db: Session) -> list[TripManifest]:
    """List all bus/trip manifests ordered newest first with attached parcels."""
    return (
        db.query(TripManifest)
        .options(selectinload(TripManifest.parcels))
        .order_by(TripManifest.created_at.desc(), TripManifest.id.desc())
        .all()
    )


def create_manifest(db: Session, manifest_in: TripManifestCreate) -> TripManifest:
    """Create a new TripManifest in LOADING state and attach selected REGISTERED parcels."""
    parcel_ids = manifest_in.parcel_ids
    selected_parcels: list[Parcel] = []

    if parcel_ids:
        selected_parcels = (
            db.query(Parcel).filter(Parcel.id.in_(parcel_ids)).all()
        )
        found_ids = {p.id for p in selected_parcels}
        missing_ids = [pid for pid in parcel_ids if pid not in found_ids]
        if missing_ids:
            raise ManifestValidationError(
                f"Parcel ID(s) not found: {', '.join(str(pid) for pid in missing_ids)}"
            )

        non_registered = [
            f"{p.tracking_id} ({p.status})"
            for p in selected_parcels
            if p.status != "REGISTERED"
        ]
        if non_registered:
            raise ManifestValidationError(
                "Only REGISTERED parcels can be attached to a new manifest. "
                f"Ineligible parcel(s): {', '.join(non_registered)}"
            )

        already_assigned = [
            p.tracking_id for p in selected_parcels if p.manifest_id is not None
        ]
        if already_assigned:
            raise ManifestValidationError(
                "Parcel(s) are already attached to another manifest: "
                f"{', '.join(already_assigned)}"
            )

    manifest = TripManifest(
        manifest_code=generate_unique_manifest_code(db),
        origin_city=manifest_in.origin_city,
        destination_city=manifest_in.destination_city,
        vehicle_plate=manifest_in.vehicle_plate,
        driver_name=manifest_in.driver_name,
        driver_phone=manifest_in.driver_phone,
        departure_time=manifest_in.departure_time,
        status="LOADING",
        created_at=utc_now(),
    )

    try:
        db.add(manifest)
        db.flush()  # Populate manifest.id within the transaction

        for parcel in selected_parcels:
            parcel.manifest_id = manifest.id

        db.commit()
        return _get_manifest_with_parcels(db, manifest.id)
    except Exception:
        db.rollback()
        raise


def dispatch_manifest(db: Session, manifest_id: int) -> TripManifest:
    """Atomically transition manifest to IN_TRANSIT and advance all attached
    REGISTERED parcels to IN_TRANSIT with status history audit notes.
    """
    manifest = _get_manifest_with_parcels(db, manifest_id)
    if manifest is None:
        raise ManifestNotFoundError(f"Manifest with ID {manifest_id} not found")

    if manifest.status == "IN_TRANSIT":
        raise InvalidManifestTransitionError(
            f"Manifest '{manifest.manifest_code}' is already IN_TRANSIT."
        )
    if manifest.status == "ARRIVED":
        raise InvalidManifestTransitionError(
            f"Manifest '{manifest.manifest_code}' has already ARRIVED and cannot be dispatched."
        )
    if manifest.status != "LOADING":
        raise InvalidManifestTransitionError(
            f"Manifest '{manifest.manifest_code}' cannot be dispatched from status '{manifest.status}'."
        )

    now = utc_now()
    manifest.status = "IN_TRANSIT"

    dispatch_note = (
        f"Dispatched on manifest {manifest.manifest_code} "
        f"({manifest.vehicle_plate}, driver: {manifest.driver_name})"
    )

    for parcel in manifest.parcels:
        if parcel.status == "REGISTERED":
            parcel.status = "IN_TRANSIT"
            parcel.updated_at = now
            parcel.status_history.append(
                ParcelStatusHistory(
                    status="IN_TRANSIT",
                    note=dispatch_note,
                    timestamp=now,
                )
            )

    try:
        db.commit()
        return _get_manifest_with_parcels(db, manifest.id)
    except Exception:
        db.rollback()
        raise


def arrive_manifest(db: Session, manifest_id: int) -> TripManifest:
    """Atomically transition manifest to ARRIVED and advance all attached
    IN_TRANSIT parcels to ARRIVED with status history audit notes.
    """
    manifest = _get_manifest_with_parcels(db, manifest_id)
    if manifest is None:
        raise ManifestNotFoundError(f"Manifest with ID {manifest_id} not found")

    if manifest.status == "ARRIVED":
        raise InvalidManifestTransitionError(
            f"Manifest '{manifest.manifest_code}' has already ARRIVED."
        )
    if manifest.status != "IN_TRANSIT":
        raise InvalidManifestTransitionError(
            f"Manifest '{manifest.manifest_code}' must be IN_TRANSIT before marking ARRIVED "
            f"(current status: '{manifest.status}')."
        )

    now = utc_now()
    manifest.status = "ARRIVED"

    arrival_note = (
        f"Arrived at {manifest.destination_city} via manifest {manifest.manifest_code} "
        f"({manifest.vehicle_plate})"
    )

    for parcel in manifest.parcels:
        if parcel.status == "IN_TRANSIT":
            parcel.status = "ARRIVED"
            parcel.updated_at = now
            parcel.status_history.append(
                ParcelStatusHistory(
                    status="ARRIVED",
                    note=arrival_note,
                    timestamp=now,
                )
            )

    try:
        db.commit()
        return _get_manifest_with_parcels(db, manifest.id)
    except Exception:
        db.rollback()
        raise
