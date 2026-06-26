"""
ORM model for the activity-history / audit log.
"""

from __future__ import annotations

from sqlalchemy import String, Text
from sqlalchemy.dialects.postgresql import JSON
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class ActivityLog(Base):
    """Tracks every significant user action for the dashboard timeline."""

    __tablename__ = "activity_log"

    activity_type: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        index=True,
    )  # chat | invoice | journal | document | ratio
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    metadata_json: Mapped[dict | None] = mapped_column(
        "metadata",
        JSON,
        nullable=True,
        default=dict,
    )

    def __repr__(self) -> str:
        return (
            f"<ActivityLog id={self.id!s} type={self.activity_type!r} "
            f"title={self.title!r}>"
        )
