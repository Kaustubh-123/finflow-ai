"""
Activity history API endpoints.

GET    /history      – Paginated activity log with search and type filter
DELETE /history/{id} – Delete a single history item
"""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import require_api_key
from app.db.session import get_db
from app.models.history import ActivityLog
from app.schemas.history import HistoryItem, HistoryListResponse

router = APIRouter(dependencies=[Depends(require_api_key)])


@router.get(
    "",
    response_model=HistoryListResponse,
    summary="List activity history",
)
async def list_history(
    page: int = Query(default=1, ge=1, description="Page number"),
    per_page: int = Query(default=20, ge=1, le=100, description="Items per page"),
    search: str | None = Query(default=None, description="Search in title/description"),
    activity_type: str | None = Query(
        default=None,
        alias="type",
        description="Filter by activity type (chat, invoice, journal, document, ratio)",
    ),
    db: AsyncSession = Depends(get_db),
) -> HistoryListResponse:
    """Return paginated activity history with optional search and type filter."""
    # Base query
    base = select(ActivityLog)

    # Apply filters
    if activity_type:
        base = base.where(ActivityLog.activity_type == activity_type)
    if search:
        pattern = f"%{search}%"
        base = base.where(
            or_(
                ActivityLog.title.ilike(pattern),
                ActivityLog.description.ilike(pattern),
            )
        )

    # Total count
    count_stmt = select(func.count()).select_from(base.subquery())
    total = (await db.execute(count_stmt)).scalar() or 0

    # Paginated results
    offset = (page - 1) * per_page
    stmt = base.order_by(ActivityLog.created_at.desc()).offset(offset).limit(per_page)
    result = await db.execute(stmt)
    logs = result.scalars().all()

    items = [
        HistoryItem(
            id=log.id,
            type=log.activity_type,
            title=log.title,
            description=log.description,
            metadata=log.metadata_json,
            created_at=log.created_at,
        )
        for log in logs
    ]

    return HistoryListResponse(
        items=items,
        total=total,
        page=page,
        per_page=per_page,
    )


@router.delete(
    "/{history_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete history item",
)
async def delete_history_item(
    history_id: str,
    db: AsyncSession = Depends(get_db),
) -> None:
    """Delete a single activity log entry."""
    try:
        log = await db.get(ActivityLog, uuid.UUID(history_id))
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid UUID"
        )

    if log is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="History item not found"
        )

    await db.delete(log)
