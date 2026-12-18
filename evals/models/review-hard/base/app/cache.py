_cache: dict[str, dict] = {}


def cache_key(user_id: int, item_id: int) -> str:
    return f"{user_id}:{item_id}"


def get_cached(user_id: int, item_id: int):
    return _cache.get(cache_key(user_id, item_id))


def put_cached(user_id: int, item_id: int, value: dict) -> None:
    _cache[cache_key(user_id, item_id)] = value
