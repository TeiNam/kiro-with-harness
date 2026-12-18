from app.db import connect


class InsufficientFunds(Exception):
    pass


def withdraw(db_path: str, account_id: int, amount: int) -> int:
    """Withdraw `amount` and return the new balance."""
    conn = connect(db_path)
    try:
        row = conn.execute("SELECT balance FROM accounts WHERE id = ?", (account_id,)).fetchone()
        if row is None or row["balance"] < amount:
            raise InsufficientFunds(account_id)
        new_balance = row["balance"] - amount
        conn.execute("UPDATE accounts SET balance = ? WHERE id = ?", (new_balance, account_id))
        conn.commit()
        return new_balance
    finally:
        conn.close()
