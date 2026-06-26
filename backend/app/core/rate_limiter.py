"""
In-memory token-bucket rate limiter exposed as a FastAPI dependency.

Each unique client (identified by IP address) gets its own bucket.
The bucket refills at a steady rate and bursts are allowed up to the
configured maximum.
"""

from __future__ import annotations

import time
from dataclasses import dataclass, field

from fastapi import Depends, HTTPException, Request, status

from app.core.config import Settings, get_settings


@dataclass
class _TokenBucket:
    """Token-bucket state for a single client."""

    capacity: int
    tokens: float = field(init=False)
    last_refill: float = field(init=False)
    refill_rate: float = 0.0  # tokens per second

    def __post_init__(self) -> None:
        self.tokens = float(self.capacity)
        self.last_refill = time.monotonic()

    def consume(self) -> bool:
        """Try to consume one token.  Returns True on success."""
        now = time.monotonic()
        elapsed = now - self.last_refill
        self.tokens = min(self.capacity, self.tokens + elapsed * self.refill_rate)
        self.last_refill = now

        if self.tokens >= 1.0:
            self.tokens -= 1.0
            return True
        return False


class RateLimiter:
    """Process-wide, per-client rate limiter backed by token buckets."""

    def __init__(self) -> None:
        self._buckets: dict[str, _TokenBucket] = {}

    def _get_bucket(self, key: str, capacity: int, window: int) -> _TokenBucket:
        bucket = self._buckets.get(key)
        if bucket is None:
            bucket = _TokenBucket(
                capacity=capacity,
                refill_rate=capacity / window,
            )
            self._buckets[key] = bucket
        return bucket

    def check(self, key: str, capacity: int, window: int) -> bool:
        """Return True if the request is allowed, False otherwise."""
        bucket = self._get_bucket(key, capacity, window)
        return bucket.consume()

    def cleanup(self, max_age: float = 3600.0) -> None:
        """Remove stale buckets older than *max_age* seconds."""
        now = time.monotonic()
        stale = [
            k
            for k, b in self._buckets.items()
            if now - b.last_refill > max_age
        ]
        for k in stale:
            del self._buckets[k]


# Module-level singleton
_limiter = RateLimiter()


def get_rate_limiter() -> RateLimiter:
    """Return the global rate limiter instance."""
    return _limiter


async def rate_limit_dependency(
    request: Request,
    settings: Settings = Depends(get_settings),
    limiter: RateLimiter = Depends(get_rate_limiter),
) -> None:
    """FastAPI dependency that enforces per-IP rate limiting.

    Raises ``429 Too Many Requests`` when the caller exceeds the
    configured threshold.
    """
    client_ip = request.client.host if request.client else "unknown"
    allowed = limiter.check(
        key=client_ip,
        capacity=settings.RATE_LIMIT_REQUESTS,
        window=settings.RATE_LIMIT_WINDOW,
    )
    if not allowed:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Rate limit exceeded. Please try again later.",
        )
