"""
Pydantic v2 schemas for the document RAG feature.
"""

from __future__ import annotations

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field


class DocumentUploadResponse(BaseModel):
    """Response after a document is uploaded, chunked, and embedded."""

    model_config = {"from_attributes": True}

    id: UUID
    filename: str
    chunk_count: int
    created_at: datetime


class DocumentQueryRequest(BaseModel):
    """Query request for searching across uploaded documents."""

    query: str = Field(..., min_length=1, max_length=5000)
    document_id: str | None = Field(
        default=None,
        description="Optionally scope the search to a single document.",
    )


class Citation(BaseModel):
    """A cited chunk from the document corpus."""

    content: str
    page: int | None = None
    score: float = Field(default=0.0, ge=0.0, le=1.0)


class DocumentQueryResponse(BaseModel):
    """AI-generated answer backed by document citations."""

    answer: str
    citations: list[Citation] = []


class DocumentListItem(BaseModel):
    """Lightweight document summary for list endpoints."""

    model_config = {"from_attributes": True}

    id: UUID
    filename: str
    file_type: str
    file_size: int
    chunk_count: int
    created_at: datetime
