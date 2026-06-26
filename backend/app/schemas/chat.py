"""
Pydantic v2 schemas for the chat feature.
"""

from __future__ import annotations

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field


class ChatMessageCreate(BaseModel):
    """Payload sent by the client to post a new message."""

    content: str = Field(..., min_length=1, max_length=10_000)
    session_id: str | None = Field(
        default=None,
        description="Existing session UUID. Omit to create a new session.",
    )


class ChatMessageResponse(BaseModel):
    """A single chat message returned to the client."""

    model_config = {"from_attributes": True}

    role: str
    content: str
    created_at: datetime


class ChatSessionResponse(BaseModel):
    """Full chat session with its message history."""

    model_config = {"from_attributes": True}

    id: UUID
    title: str
    messages: list[ChatMessageResponse] = []
    created_at: datetime


class ChatSessionListItem(BaseModel):
    """Lightweight summary used in the session list endpoint."""

    model_config = {"from_attributes": True}

    id: UUID
    title: str
    created_at: datetime
    updated_at: datetime
