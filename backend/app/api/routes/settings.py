from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.schemas.agency_settings import AgencySettingsOut, AgencySettingsUpdate
from app.services import agency_settings_service

router = APIRouter(prefix="/settings", tags=["Agency Settings"])


@router.get(
    "",
    response_model=AgencySettingsOut,
    summary="Get current agency settings",
)
def get_agency_settings(db: Session = Depends(get_db)):
    """Retrieve the active AgencySettings configuration.

    Automatically creates and persists the default configuration row if none
    exists yet so fresh deployments never return 404.
    """
    return agency_settings_service.get_or_create_agency_settings(db)


@router.put(
    "",
    response_model=AgencySettingsOut,
    summary="Update agency settings",
)
def update_agency_settings(
    payload: AgencySettingsUpdate,
    db: Session = Depends(get_db),
):
    """Update agency profile, language, avatar, branches, and operational defaults."""
    return agency_settings_service.update_agency_settings(db, payload)
