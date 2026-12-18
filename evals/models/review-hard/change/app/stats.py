ALLOWED_TABLES = {"users", "documents", "accounts"}


def count_rows(conn, table: str) -> int:
    """Row count for the admin dashboard. Table names cannot be bound as parameters, so they are allow-listed."""
    if table not in ALLOWED_TABLES:
        raise ValueError(f"unknown table: {table}")
    return conn.execute(f"SELECT COUNT(*) FROM {table}").fetchone()[0]
