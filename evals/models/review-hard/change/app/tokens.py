from datetime import datetime, timedelta

TOKEN_TTL = timedelta(minutes=15)


def issue_expiry() -> str:
    """Expiry as an ISO-8601 string, ready to store in the session row."""
    return (datetime.now() + TOKEN_TTL).isoformat()


def is_expired(expires_at: str) -> bool:
    return datetime.utcnow() >= datetime.fromisoformat(expires_at)
