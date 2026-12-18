import json
import logging

log = logging.getLogger(__name__)


def write_event(path: str, event: dict) -> None:
    with open(path, "a", encoding="utf-8") as f:
        f.write(json.dumps(event) + "\n")
