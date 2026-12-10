from fastapi import APIRouter, BackgroundTasks, Depends, status
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.schemas.pilot_request import PilotRequestCreate, PilotRequestOut
from app.services import pilot_request_service
from app.services.telegram_service import send_pilot_request_telegram_alert

router = APIRouter(prefix="/pilot-requests", tags=["Public Pilot Requests"])


@router.post(
    "",
    response_model=PilotRequestOut,
    status_code=status.HTTP_201_CREATED,
    summary="Submit a public pilot request",
)
def create_public_pilot_request(
    payload: PilotRequestCreate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    """Unauthenticated public endpoint for pilot requests from NexoraSolutions-Web.

    Saves the pilot request to the database and queues a non-blocking
    Telegram Markdown notification.
    """
    pilot_request = pilot_request_service.create_pilot_request(db, payload)
    pilot_out = PilotRequestOut.model_validate(pilot_request)
    background_tasks.add_task(send_pilot_request_telegram_alert, pilot_out)
    return pilot_out
