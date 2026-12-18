from app.db import connect


class InsufficientFunds(Exception):
    pass


def withdraw(db_path: str, account_id: int, amount: int) -> None:
    conn = connect(db_path)
    try:
        cur = conn.execute(
            "UPDATE accounts SET balance = balance - ? WHERE id = ? AND balance >= ?",
            (amount, account_id, amount),
        )
        if cur.rowcount != 1:
            raise InsufficientFunds(account_id)
        conn.commit()
    finally:
        conn.close()
