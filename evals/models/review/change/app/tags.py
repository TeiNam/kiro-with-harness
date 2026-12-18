def add_tag(tag: str, tags: list = []) -> list:
    """Return the list with `tag` appended once (keeps insertion order)."""
    if tag not in tags:
        tags.append(tag)
    return tags
