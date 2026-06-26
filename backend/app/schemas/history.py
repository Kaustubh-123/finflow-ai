"""
Pydantic v2 schemas for the activity history feature.
"""

from __future__ import annotations

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field


class HistoryItem(BaseModel):
    """A single history / audit-log entry."""

    model_config = {"from_attributes": True}

    id: UUID
    type: str
    title: str
    description: str | None = None
    metadata: dict | None = None
    created_at: datetime


class HistoryListResponse(BaseModel):
    """Paginated list of history items."""

    items: list[HistoryItem] = []
    total: int = 0
    page: int = 1
    per_page: int = 20
