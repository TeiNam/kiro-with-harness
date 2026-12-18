def add_tag(tag: str, tags: list | None = None) -> list:
    """Return a new list with `tag` appended once."""
    result = [] if tags is None else list(tags)
    if tag not in result:
        result.append(tag)
    return result
