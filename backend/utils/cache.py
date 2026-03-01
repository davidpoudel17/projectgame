from django.core.cache import cache
from functools import wraps
import hashlib
import json


def cache_result(timeout=300, key_prefix=''):
    """Decorator to cache function results."""
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            cache_key = f'{key_prefix}:{func.__name__}:{hashlib.md5(json.dumps(str(args) + str(kwargs), sort_keys=True).encode()).hexdigest()}'
            result = cache.get(cache_key)
            if result is None:
                result = func(*args, **kwargs)
                cache.set(cache_key, result, timeout=timeout)
            return result
        return wrapper
    return decorator


def invalidate_user_cache(user_id):
    cache.delete(f'balance:{user_id}')
    cache.delete(f'profile:{user_id}')


def invalidate_leaderboard_cache():
    for period in ['DAILY', 'WEEKLY', 'ALL_TIME']:
        cache.delete(f'leaderboard:{period}')
