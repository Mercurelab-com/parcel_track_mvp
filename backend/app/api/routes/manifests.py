from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.schemas.trip_manifest import TripManifestCreate, TripManifestOut
from app.services import manifest_service

router = APIRouter(prefix="/manifests", tags=["Trip Manifests"])


@router.get(
    "",
    response_model=list[TripManifestOut],
    summary="List all bus/trip manifests",
)
def list_trip_manifests(db: Session = Depends(get_db)):
    """Retrieve all bus/trip manifests ordered newest first, including attached
    parcel counts and parcel lists.
    """
    return manifest_service.list_manifests(db)


@router.post(
    "",
    response_model=TripManifestOut,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new bus/trip manifest",
)
def create_trip_manifest(
    payload: TripManifestCreate,
    db: Session = Depends(get_db),
):
    """Create a new bus/trip manifest in LOADING state and attach the selected
    REGISTERED parcels.
    """
    try:
        return manifest_service.create_manifest(db, payload)
    except manifest_service.ManifestValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        )


@router.post(
    "/{manifest_id}/dispatch",
    response_model=TripManifestOut,
    summary="Dispatch a bus/trip manifest",
)
def dispatch_trip_manifest(
    manifest_id: int,
    db: Session = Depends(get_db),
):
    """Atomically set manifest status to IN_TRANSIT and transition all attached
    REGISTERED parcels to IN_TRANSIT.
    """
    try:
        return manifest_service.dispatch_manifest(db, manifest_id)
    except manifest_service.ManifestNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        )
    except manifest_service.InvalidManifestTransitionError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        )


@router.post(
    "/{manifest_id}/arrive",
    response_model=TripManifestOut,
    summary="Mark a bus/trip manifest as arrived",
)
def arrive_trip_manifest(
    manifest_id: int,
    db: Session = Depends(get_db),
):
    """Atomically set manifest status to ARRIVED and transition all attached
    IN_TRANSIT parcels to ARRIVED.
    """
    try:
        return manifest_service.arrive_manifest(db, manifest_id)
    except manifest_service.ManifestNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        )
    except manifest_service.InvalidManifestTransitionError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        )
