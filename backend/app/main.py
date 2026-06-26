"""
FinFlow AI – FastAPI application entry point.

Configures middleware, lifespan events, health check, and mounts all
API routers.
"""

from __future__ import annotations

from contextlib import asynccontextmanager
from collections.abc import AsyncGenerator

from fastapi import FastAPI, status
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response

from app.api.router import api_router
from app.core.config import get_settings
from app.core.logging import bind_request_id, get_logger, setup_logging
from app.db.session import close_db, init_db

logger = get_logger(__name__)


# ── Request-ID middleware ────────────────────────────────────────────────
class RequestIdMiddleware(BaseHTTPMiddleware):
    """Attach a unique request-ID to every incoming request."""

    async def dispatch(self, request: Request, call_next):  # noqa: ANN001
        request_id = request.headers.get("X-Request-ID")
        rid = bind_request_id(request_id)
        response: Response = await call_next(request)
        response.headers["X-Request-ID"] = rid
        return response


# ── Lifespan ─────────────────────────────────────────────────────────────
@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncGenerator[None, None]:
    """Startup / shutdown lifecycle hooks."""
    setup_logging()
    logger.info("application_starting")
    await init_db()
    logger.info("application_ready")
    yield
    await close_db()
    logger.info("application_shutdown")


# ── Application factory ─────────────────────────────────────────────────
settings = get_settings()

app = FastAPI(
    title="FinFlow AI API",
    description=(
        "AI-powered finance workflow assistant — chat, SAP FICO guidance, "
        "invoice analysis, journal entries, financial ratios, and document RAG."
    ),
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
)

# ── Middleware ────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(RequestIdMiddleware)

# ── Routers ──────────────────────────────────────────────────────────────
app.include_router(api_router)


# ── Health check ─────────────────────────────────────────────────────────
@app.get(
    "/health",
    tags=["Health"],
    status_code=status.HTTP_200_OK,
    summary="Health check",
)
async def health_check() -> dict[str, str]:
    """Return a simple health-check response."""
    return {"status": "healthy", "version": "1.0.0"}
