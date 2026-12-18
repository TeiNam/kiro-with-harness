import hmac
import os

API_TOKEN = os.environ.get("API_TOKEN", "")


def check_token(header_value: str) -> bool:
    """Return True when the Authorization header carries the service token."""
    if not API_TOKEN:
        return False
    prefix = "Bearer "
    if not header_value.startswith(prefix):
        return False
    return hmac.compare_digest(header_value[len(prefix):], API_TOKEN)
