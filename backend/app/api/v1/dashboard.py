"""
Dashboard API endpoint.

GET /dashboard – Aggregate stats and recent activity
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import require_api_key
from app.db.session import get_db
from app.models.chat import ChatSession
from app.models.document import Document
from app.models.history import ActivityLog
from app.models.invoice import Invoice
from app.models.journal import JournalEntry
from app.schemas.dashboard import (
    DashboardResponse,
    DashboardStats,
    RecentActivity,
)

router = APIRouter(dependencies=[Depends(require_api_key)])


@router.get(
    "",
    response_model=DashboardResponse,
    summary="Get dashboard data",
)
async def get_dashboard(
    db: AsyncSession = Depends(get_db),
) -> DashboardResponse:
    """Return aggregate statistics and the 20 most recent activity items."""
    # ── Counts ───────────────────────────────────────────────────────────
    doc_count = (await db.execute(select(func.count(Document.id)))).scalar() or 0
    inv_count = (await db.execute(select(func.count(Invoice.id)))).scalar() or 0
    jnl_count = (await db.execute(select(func.count(JournalEntry.id)))).scalar() or 0
    chat_count = (await db.execute(select(func.count(ChatSession.id)))).scalar() or 0

    stats = DashboardStats(
        total_documents=doc_count,
        invoices_processed=inv_count,
        journal_entries=jnl_count,
        ai_chats=chat_count,
    )

    # ── Recent activity ──────────────────────────────────────────────────
    stmt = (
        select(ActivityLog)
        .order_by(ActivityLog.created_at.desc())
        .limit(20)
    )
    result = await db.execute(stmt)
    logs = result.scalars().all()

    recent = [
        RecentActivity(
            id=log.id,
            type=log.activity_type,
            title=log.title,
            description=log.description,
            created_at=log.created_at,
        )
        for log in logs
    ]

    return DashboardResponse(stats=stats, recent_activity=recent)
