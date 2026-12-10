from datetime import datetime, timezone
from sqlalchemy.orm import Session

from app.models.pilot_request import PilotRequest
from app.schemas.pilot_request import PilotRequestCreate


def utc_now() -> datetime:
    """Return timezone-aware current UTC datetime."""
    return datetime.now(timezone.utc)


def create_pilot_request(
    db: Session,
    pilot_in: PilotRequestCreate,
) -> PilotRequest:
    """Persist a new public pilot request lead in the database."""
    pilot_request = PilotRequest(
        full_name=pilot_in.full_name,
        company_name=pilot_in.company_name,
        whatsapp_phone=pilot_in.whatsapp_phone,
        product_or_tier=pilot_in.product_or_tier,
        branch_count=pilot_in.branch_count,
        notes=pilot_in.notes,
        status="NEW",
        created_at=utc_now(),
    )

    try:
        db.add(pilot_request)
        db.commit()
        db.refresh(pilot_request)
        return pilot_request
    except Exception:
        db.rollback()
        raise
