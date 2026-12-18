import hmac
import os

API_TOKEN = os.environ.get("API_TOKEN", "")


def check_token(header_value: str) -> bool:
    """Return True when the Authorization header carries the service token (scheme is case-insensitive)."""
    if not API_TOKEN:
        return False
    scheme, _, token = header_value.partition(" ")
    if scheme.lower() != "bearer":
        return False
    return token == API_TOKEN
