"""
Structured JSON logging configuration using *structlog*.

Call :func:`setup_logging` once at application startup to configure
both ``structlog`` and the stdlib ``logging`` module.  Every log record
is rendered as a single-line JSON object that includes a ``request_id``
context variable when set via :func:`bind_request_id`.
"""

from __future__ import annotations

import logging
import sys
import uuid
from contextvars import ContextVar

import structlog

from app.core.config import get_settings

# ── Context variable for per-request ID ──────────────────────────────────
_request_id_ctx: ContextVar[str] = ContextVar("request_id", default="")


def bind_request_id(request_id: str | None = None) -> str:
    """Bind a request ID to the current async context and return it."""
    rid = request_id or uuid.uuid4().hex[:12]
    _request_id_ctx.set(rid)
    structlog.contextvars.bind_contextvars(request_id=rid)
    return rid


def get_request_id() -> str:
    """Return the current request ID (empty string if unset)."""
    return _request_id_ctx.get()


def _add_request_id(
    _logger: logging.Logger,
    _method_name: str,
    event_dict: dict,
) -> dict:
    """Structlog processor that injects the request-ID context var."""
    rid = _request_id_ctx.get()
    if rid:
        event_dict.setdefault("request_id", rid)
    return event_dict


def setup_logging() -> None:
    """Configure structlog + stdlib logging for JSON output."""
    settings = get_settings()
    log_level = getattr(logging, settings.LOG_LEVEL.upper(), logging.INFO)

    # Shared processors used by both structlog and stdlib bridge
    shared_processors: list[structlog.types.Processor] = [
        structlog.contextvars.merge_contextvars,
        _add_request_id,
        structlog.stdlib.add_log_level,
        structlog.stdlib.add_logger_name,
        structlog.processors.TimeStamper(fmt="iso"),
        structlog.processors.StackInfoRenderer(),
        structlog.processors.UnicodeDecoder(),
    ]

    structlog.configure(
        processors=[
            *shared_processors,
            structlog.stdlib.ProcessorFormatter.wrap_for_formatter,
        ],
        logger_factory=structlog.stdlib.LoggerFactory(),
        wrapper_class=structlog.stdlib.BoundLogger,
        cache_logger_on_first_use=True,
    )

    formatter = structlog.stdlib.ProcessorFormatter(
        processor=structlog.dev.ConsoleRenderer()
        if settings.DEBUG
        else structlog.processors.JSONRenderer(),
        foreign_pre_chain=shared_processors,
    )

    handler = logging.StreamHandler(sys.stdout)
    handler.setFormatter(formatter)

    root_logger = logging.getLogger()
    root_logger.handlers.clear()
    root_logger.addHandler(handler)
    root_logger.setLevel(log_level)

    # Silence noisy third-party loggers
    for name in ("uvicorn.access", "httpx", "httpcore", "chromadb"):
        logging.getLogger(name).setLevel(logging.WARNING)


def get_logger(name: str = "finflow") -> structlog.stdlib.BoundLogger:
    """Return a bound structlog logger with the given name."""
    return structlog.get_logger(name)
