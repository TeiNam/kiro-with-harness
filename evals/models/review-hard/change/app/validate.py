import re

_USERNAME = re.compile(r"^([a-z0-9_]+\.?)+$")


def valid_username(name: str) -> bool:
    """Usernames may contain dots between parts, like "jane.doe"; the caller checks the length."""
    return bool(_USERNAME.match(name))
