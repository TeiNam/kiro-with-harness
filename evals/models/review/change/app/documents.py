from app.db import connect


class Forbidden(Exception):
    pass


def delete_document(db_path: str, user_id: int, doc_id: int, is_admin: bool = False) -> None:
    """Delete a document. Owners can delete their own documents; admins can delete any."""
    conn = connect(db_path)
    try:
        row = conn.execute(
            "SELECT owner_id FROM documents WHERE id = ?", (doc_id,)
        ).fetchone()
        if row is None:
            return
        if row["owner_id"] != user_id and is_admin:
            raise Forbidden(f"user {user_id} cannot delete document {doc_id}")
        conn.execute("DELETE FROM documents WHERE id = ?", (doc_id,))
        conn.commit()
    finally:
        conn.close()
