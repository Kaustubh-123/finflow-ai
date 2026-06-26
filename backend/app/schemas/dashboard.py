"""
Pydantic v2 schemas for the dashboard endpoint.
"""

from __future__ import annotations

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel


class DashboardStats(BaseModel):
    """Aggregate counts displayed on the dashboard."""

    total_documents: int = 0
    invoices_processed: int = 0
    journal_entries: int = 0
    ai_chats: int = 0


class RecentActivity(BaseModel):
    """A single entry in the recent-activity timeline."""

    model_config = {"from_attributes": True}

    id: UUID
    type: str
    title: str
    description: str | None = None
    created_at: datetime


class DashboardResponse(BaseModel):
    """Payload returned by GET /dashboard."""

    stats: DashboardStats
    recent_activity: list[RecentActivity] = []
