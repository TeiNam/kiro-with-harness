import sqlite3


def connect(path: str, timeout: float = 5.0) -> sqlite3.Connection:
    """Open a SQLite connection that returns rows as mappings."""
    conn = sqlite3.connect(path, timeout=timeout)
    conn.row_factory = sqlite3.Row
    return conn
