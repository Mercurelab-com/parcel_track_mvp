from fastapi import APIRouter, BackgroundTasks, Depends, status
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.schemas.support_ticket import SupportTicketCreate, SupportTicketOut
from app.services import support_ticket_service
from app.services.telegram_service import send_support_ticket_telegram_alert

router = APIRouter(prefix="/support", tags=["Agency Support"])


@router.post(
    "/tickets",
    response_model=SupportTicketOut,
    status_code=status.HTTP_201_CREATED,
    summary="Submit an agency support ticket",
)
def create_support_ticket(
    payload: SupportTicketCreate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    """Persist and log an agency support request and trigger a non-blocking
    Telegram alert if configured.
    """
    ticket = support_ticket_service.create_support_ticket(db, payload)
    ticket_out = SupportTicketOut.model_validate(ticket)
    background_tasks.add_task(send_support_ticket_telegram_alert, ticket_out)
    return ticket_out
