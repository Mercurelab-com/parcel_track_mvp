import logging
import os
from datetime import timezone
import httpx

from app.schemas.pilot_request import PilotRequestOut

logger = logging.getLogger(__name__)

TELEGRAM_API_BASE_URL = "https://api.telegram.org"
TELEGRAM_TIMEOUT_SECONDS = 10.0


def _escape_markdown(value: str) -> str:
    """Escape special characters for Telegram legacy Markdown parse_mode."""
    escaped = value
    for char in ("\\", "_", "*", "`", "["):
        escaped = escaped.replace(char, f"\\{char}")
    return escaped


def format_pilot_request_markdown(pilot_request: PilotRequestOut) -> str:
    """Build a Markdown-formatted Telegram lead alert for a pilot request."""
    created_at = pilot_request.created_at
    if created_at.tzinfo is None:
        created_at = created_at.replace(tzinfo=timezone.utc)
    else:
        created_at = created_at.astimezone(timezone.utc)
    timestamp_str = created_at.strftime("%Y-%m-%d %H:%M:%S UTC")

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


async def send_pilot_request_telegram_alert(pilot_request: PilotRequestOut) -> bool:
    """Send a non-blocking Markdown alert to Telegram for a new pilot request.

    Logs a warning and skips silently when TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID
    is not configured, and catches transport/API errors so lead submission never fails.
    """
    bot_token = (os.getenv("TELEGRAM_BOT_TOKEN") or "").strip()
    chat_id = (os.getenv("TELEGRAM_CHAT_ID") or "").strip()

    if not bot_token or not chat_id:
        logger.warning(
            "Skipping Telegram alert for pilot request #%s: "
            "TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID is not set.",
            pilot_request.id,
        )
        return False

    url = f"{TELEGRAM_API_BASE_URL}/bot{bot_token}/sendMessage"
    payload = {
        "chat_id": chat_id,
        "text": format_pilot_request_markdown(pilot_request),
        "parse_mode": "Markdown",
    }

    try:
        async with httpx.AsyncClient(timeout=TELEGRAM_TIMEOUT_SECONDS) as client:
            response = await client.post(url, json=payload)

        if response.is_error:
            logger.warning(
                "Telegram alert failed for pilot request #%s with HTTP %s: %s",
                pilot_request.id,
                response.status_code,
                response.text,
            )
            return False

        logger.info("Sent Telegram alert for pilot request #%s.", pilot_request.id)
        return True
    except httpx.HTTPError as exc:
        logger.warning(
            "Telegram alert HTTP error for pilot request #%s: %s",
            pilot_request.id,
            exc.__class__.__name__,
        )
        return False
    except Exception:
        logger.exception(
            "Unexpected error sending Telegram alert for pilot request #%s.",
            pilot_request.id,
        )
        return False
