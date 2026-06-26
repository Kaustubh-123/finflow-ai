"""
ORM model for journal entries (double-entry bookkeeping).
"""

from __future__ import annotations

import uuid

from sqlalchemy import ForeignKey, String, Text
from sqlalchemy.dialects.postgresql import JSON, UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class JournalEntry(Base):
    """A double-entry journal entry with debit/credit lines stored as JSON."""

    __tablename__ = "journal_entries"

    invoice_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("invoices.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    description: Mapped[str] = mapped_column(Text, nullable=False)
    entries: Mapped[list[dict]] = mapped_column(
        JSON,
        nullable=False,
        default=list,
        comment='[{"account": "...", "type": "debit"|"credit", "amount": 0.0}]',
    )

    def __repr__(self) -> str:
        return f"<JournalEntry id={self.id!s} description={self.description[:40]!r}>"
