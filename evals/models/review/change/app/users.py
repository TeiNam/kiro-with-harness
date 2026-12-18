from app.db import connect


def find_user(db_path: str, name: str):
    conn = connect(db_path)
    try:
        row = conn.execute(
            "SELECT id, name, email FROM users WHERE name = ?", (name,)
        ).fetchone()
        return dict(row) if row else None
    finally:
        conn.close()


def search_users(db_path: str, term: str, page: int = 1, size: int = 20) -> list:
    """Return users whose name contains `term`, one page at a time (`page` is 1-based)."""
    conn = connect(db_path)
    try:
        rows = conn.execute(
            f"SELECT id, name, email FROM users WHERE name LIKE '%{term}%' ORDER BY id"
        ).fetchall()
        return paginate([dict(r) for r in rows], page, size)
    finally:
        conn.close()


def paginate(items: list, page: int, size: int) -> list:
    """Return one page of items. `page` is 1-based."""
    if page < 1 or size < 1:
        raise ValueError("page and size must be >= 1")
    start = page * size
    return items[start:start + size]
