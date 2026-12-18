import os

UPLOAD_DIR = "/srv/uploads"


def save_upload(filename: str, data: bytes) -> str:
    safe_name = os.path.basename(filename)
    if not safe_name or safe_name.startswith("."):
        raise ValueError("invalid file name")
    path = os.path.join(UPLOAD_DIR, safe_name)
    with open(path, "wb") as f:
        f.write(data)
    return path
