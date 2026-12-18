import os

UPLOAD_DIR = "/srv/uploads"


def save_upload(filename: str, data: bytes) -> str:
    """Save an upload. Callers may pass a relative sub-path such as "2026/report.pdf"."""
    if ".." in filename.split("/"):
        raise ValueError("invalid file name")
    path = os.path.join(UPLOAD_DIR, filename)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as f:
        f.write(data)
    return path
