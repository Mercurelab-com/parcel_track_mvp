import logging
from datetime import datetime, timezone
from sqlalchemy.orm import Session

from app.models.agency_settings import DEFAULT_AGENCY_NAME
from app.models.support_ticket import SupportTicket
from app.schemas.support_ticket import SupportTicketCreate
from app.services.agency_settings_service import get_or_create_agency_settings

logger = logging.getLogger(__name__)


def utc_now() -> datetime:
    """Return timezone-aware current UTC datetime."""
    return datetime.now(timezone.utc)


def create_support_ticket(
    db: Session,
    ticket_in: SupportTicketCreate,
) -> SupportTicket:
    """Persist and log an agency support ticket."""
    agency_name = ticket_in.agency_name
    branch_name = ticket_in.branch_name

    if not agency_name or not branch_name:
        current_settings = get_or_create_agency_settings(db)
        if not agency_name:
            agency_name = current_settings.agency_name or DEFAULT_AGENCY_NAME
        if not branch_name:
            branch_name = current_settings.primary_branch

    ticket = SupportTicket(
        agency_name=agency_name,
        branch_name=branch_name,
        category=ticket_in.category,
        subject=ticket_in.subject,
        message=ticket_in.message,
        contact_phone=ticket_in.contact_phone,
        status="OPEN",
        created_at=utc_now(),
    )

    try:
        db.add(ticket)
        db.commit()
        db.refresh(ticket)
        logger.info(
            "Support ticket #%s created for agency '%s' (branch='%s', category='%s'): %s",
            ticket.id,
            ticket.agency_name,
            ticket.branch_name or "unspecified",
            ticket.category,
            ticket.subject,
        )
        return ticket
    except Exception:
        db.rollback()
        raise
