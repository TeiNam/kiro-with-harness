from datetime import datetime, timedelta, timezone

TOKEN_TTL = timedelta(minutes=15)


def issue_expiry() -> datetime:
    return datetime.now(timezone.utc) + TOKEN_TTL


def is_expired(expires_at: datetime) -> bool:
    return datetime.now(timezone.utc) >= expires_at
