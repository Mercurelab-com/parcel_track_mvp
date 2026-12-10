from datetime import datetime, timezone
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.agency_settings import (
    AgencySettings,
    DEFAULT_AGENCY_NAME,
    DEFAULT_CURRENCY,
    DEFAULT_LANGUAGE,
    DEFAULT_PRIMARY_BRANCH,
    DEFAULT_WAYBILL_PREFIX,
    default_active_cities,
)
from app.schemas.agency_settings import AgencySettingsUpdate

DEFAULT_SETTINGS_ID = 1

# Fields allowed to be explicitly cleared to None during PUT updates
NULLABLE_SETTINGS_FIELDS = {"avatar_url", "support_phone"}


def utc_now() -> datetime:
    """Return timezone-aware current UTC datetime."""
    return datetime.now(timezone.utc)


def get_or_create_agency_settings(db: Session) -> AgencySettings:
    """Return the agency settings row, creating the default row if none exists."""
    settings_row = (
        db.query(AgencySettings)
        .filter(AgencySettings.id == DEFAULT_SETTINGS_ID)
        .first()
    )
    if settings_row is not None:
        return settings_row

    settings_row = AgencySettings(
        id=DEFAULT_SETTINGS_ID,
        agency_name=DEFAULT_AGENCY_NAME,
        avatar_url=None,
        waybill_prefix=DEFAULT_WAYBILL_PREFIX,
        support_phone=None,
        language=DEFAULT_LANGUAGE,
        currency=DEFAULT_CURRENCY,
        primary_branch=DEFAULT_PRIMARY_BRANCH,
        active_cities=default_active_cities(),
        enable_cod=True,
        auto_whatsapp_alerts=True,
        updated_at=utc_now(),
    )

    try:
        db.add(settings_row)
        db.commit()
        db.refresh(settings_row)
        return settings_row
    except IntegrityError:
        # Handle concurrent first-request creation gracefully
        db.rollback()
        existing = (
            db.query(AgencySettings)
            .filter(AgencySettings.id == DEFAULT_SETTINGS_ID)
            .first()
        )
        if existing is not None:
            return existing
        raise
    except Exception:
        db.rollback()
        raise


def update_agency_settings(
    db: Session,
    update_in: AgencySettingsUpdate,
) -> AgencySettings:
    """Apply partial or full updates to the persisted agency settings row."""
    settings_row = get_or_create_agency_settings(db)
    update_data = update_in.model_dump(exclude_unset=True)

    for field_name, value in update_data.items():
        if value is None and field_name not in NULLABLE_SETTINGS_FIELDS:
            continue
        setattr(settings_row, field_name, value)

    settings_row.updated_at = utc_now()

    try:
        db.commit()
        db.refresh(settings_row)
        return settings_row
    except Exception:
        db.rollback()
        raise
