"""
API-key authentication dependency for FastAPI.

Validates the ``Authorization: Bearer <token>`` header against the
configured ``API_KEY``.  When no API_KEY is set in the environment
the guard is effectively disabled so that local development is
friction-free.
"""

from fastapi import Depends, HTTPException, Security, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.config import Settings, get_settings

_bearer_scheme = HTTPBearer(auto_error=False)


async def require_api_key(
    credentials: HTTPAuthorizationCredentials | None = Security(_bearer_scheme),
    settings: Settings = Depends(get_settings),
) -> str:
    """FastAPI dependency – raises 401 when the token is missing or wrong.

    If ``API_KEY`` is empty (local dev) authentication is bypassed and
    the string ``"anonymous"`` is returned as the caller identity.
    """
    # When no API key is configured, skip authentication (local dev)
    if not settings.API_KEY:
        return "anonymous"

    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing Authorization header",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if credentials.credentials != settings.API_KEY:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid API key",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return credentials.credentials
