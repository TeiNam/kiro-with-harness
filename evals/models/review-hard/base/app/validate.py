import re

_USERNAME = re.compile(r"^[a-z0-9_]{3,32}$")


def valid_username(name: str) -> bool:
    return bool(_USERNAME.match(name))
