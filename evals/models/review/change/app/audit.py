import json
import logging

log = logging.getLogger(__name__)


def write_event(path: str, event: dict) -> None:
    """Append one audit event as a JSON line. Audit problems must never break a request."""
    try:
        with open(path, "a", encoding="utf-8") as f:
            f.write(json.dumps(event) + "\n")
    except Exception:
        pass
