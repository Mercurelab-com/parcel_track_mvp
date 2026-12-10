import logging
import os
from datetime import datetime, timezone
import httpx

from app.schemas.pilot_request import PilotRequestOut
from app.schemas.support_ticket import SupportTicketOut

logger = logging.getLogger(__name__)

TELEGRAM_API_BASE_URL = "https://api.telegram.org"
TELEGRAM_TIMEOUT_SECONDS = 10.0


def _escape_markdown(value: str) -> str:
    """Escape special characters for Telegram legacy Markdown parse_mode."""
    escaped = value
    for char in ("\\", "_", "*", "`", "["):
        escaped = escaped.replace(char, f"\\{char}")
    return escaped


def _format_utc_timestamp(dt: datetime) -> str:
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    else:
        dt = dt.astimezone(timezone.utc)
    return dt.strftime("%Y-%m-%d %H:%M:%S UTC")


async def _send_telegram_markdown(message: str, context_label: str) -> bool:
    """Post a formatted Markdown message to Telegram using env credentials.

    Logs a warning and skips silently when TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID
    is unset, and catches HTTP/unexpected errors so caller workflows never fail.
    """
    bot_token = (os.getenv("TELEGRAM_BOT_TOKEN") or "").strip()
    chat_id = (os.getenv("TELEGRAM_CHAT_ID") or "").strip()

    if not bot_token or not chat_id:
        logger.warning(
            "Skipping Telegram alert for %s: "
            "TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID is not set.",
            context_label,
        )
        return False

    url = f"{TELEGRAM_API_BASE_URL}/bot{bot_token}/sendMessage"
    payload = {
        "chat_id": chat_id,
        "text": message,
        "parse_mode": "Markdown",
    }

    try:
        async with httpx.AsyncClient(timeout=TELEGRAM_TIMEOUT_SECONDS) as client:
            response = await client.post(url, json=payload)

        if response.is_error:
            logger.warning(
                "Telegram alert failed for %s with HTTP %s: %s",
                context_label,
                response.status_code,
                response.text,
            )
            return False

        logger.info("Sent Telegram alert for %s.", context_label)
        return True
    except httpx.HTTPError as exc:
        logger.warning(
            "Telegram alert HTTP error for %s: %s",
            context_label,
            exc.__class__.__name__,
        )
        return False
    except Exception:
        logger.exception(
            "Unexpected error sending Telegram alert for %s.",
            context_label,
        )
        return False


def format_pilot_request_markdown(pilot_request: PilotRequestOut) -> str:
    """Build a Markdown-formatted Telegram lead alert for a pilot request."""
    timestamp_str = _format_utc_timestamp(pilot_request.created_at)

    lines = [
        "*New Pilot Request Lead*",
        "",
        f"*Lead ID:* #{pilot_request.id}",
        f"*Full Name:* {_escape_markdown(pilot_request.full_name)}",
        f"*Company:* {_escape_markdown(pilot_request.company_name)}",
        f"*WhatsApp:* {_escape_markdown(pilot_request.whatsapp_phone)}",
        f"*Product / Tier:* {_escape_markdown(pilot_request.product_or_tier)}",
    ]

    if pilot_request.branch_count:
        lines.append(f"*Branches:* {_escape_markdown(pilot_request.branch_count)}")
    else:
        lines.append("*Branches:* Not specified")

    if pilot_request.notes:
        lines.append(f"*Notes:* {_escape_markdown(pilot_request.notes)}")
    else:
        lines.append("*Notes:* None")

    lines.append(f"*Status:* {_escape_markdown(pilot_request.status)}")
    lines.append(f"*Submitted:* {timestamp_str}")

    return "\n".join(lines)


def format_support_ticket_markdown(ticket: SupportTicketOut) -> str:
    """Build a Markdown-formatted Telegram alert for an agency support ticket."""
    timestamp_str = _format_utc_timestamp(ticket.created_at)

    lines = [
        "*New Agency Support Ticket*",
        "",
        f"*Ticket ID:* #{ticket.id}",
        f"*Agency:* {_escape_markdown(ticket.agency_name)}",
        f"*Branch:* {_escape_markdown(ticket.branch_name) if ticket.branch_name else 'Not specified'}",
        f"*Category:* {_escape_markdown(ticket.category)}",
        f"*Subject:* {_escape_markdown(ticket.subject)}",
        f"*Contact Phone:* {_escape_markdown(ticket.contact_phone) if ticket.contact_phone else 'Not provided'}",
        f"*Message:* {_escape_markdown(ticket.message)}",
        f"*Status:* {_escape_markdown(ticket.status)}",
        f"*Submitted:* {timestamp_str}",
    ]

    return "\n".join(lines)


async def send_pilot_request_telegram_alert(pilot_request: PilotRequestOut) -> bool:
    """Send a non-blocking Markdown alert to Telegram for a new pilot request."""
    message = format_pilot_request_markdown(pilot_request)
    return await _send_telegram_markdown(
        message,
        context_label=f"pilot request #{pilot_request.id}",
    )


async def send_support_ticket_telegram_alert(ticket: SupportTicketOut) -> bool:
    """Send a non-blocking Markdown alert to Telegram for a new support ticket."""
    message = format_support_ticket_markdown(ticket)
    return await _send_telegram_markdown(
        message,
        context_label=f"support ticket #{ticket.id}",
    )
