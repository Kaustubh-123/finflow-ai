"""
Pydantic v2 schemas for journal entries.
"""

from __future__ import annotations

from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field


class JournalLine(BaseModel):
    """A single debit or credit line in a journal entry."""

    account: str = Field(..., min_length=1)
    type: Literal["debit", "credit"]
    amount: float = Field(..., gt=0)


class JournalEntryCreate(BaseModel):
    """Request body for generating a journal entry from an invoice or text."""

    invoice_id: str | None = None
    description: str = Field(..., min_length=1, max_length=5000)


class JournalEntryResponse(BaseModel):
    """Full journal entry returned to the client."""

    model_config = {"from_attributes": True}

    id: UUID
    description: str
    entries: list[JournalLine]
    created_at: datetime


class JournalListItem(BaseModel):
    """Lightweight journal entry summary for list endpoints."""

    model_config = {"from_attributes": True}

    id: UUID
    description: str
    entry_count: int = 0
    created_at: datetime
