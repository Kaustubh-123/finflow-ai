"""
Chat API endpoints.

POST /chat              – Send a message and receive an AI response
GET  /chat/sessions     – List all chat sessions
GET  /chat/sessions/{id} – Get session with full message history
DELETE /chat/sessions/{id} – Delete a chat session
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.rate_limiter import rate_limit_dependency
from app.core.security import require_api_key
from app.db.session import get_db
from app.schemas.chat import (
    ChatMessageCreate,
    ChatMessageResponse,
    ChatSessionListItem,
    ChatSessionResponse,
)
from app.services.ai_chat import AIChatService

router = APIRouter(dependencies=[Depends(require_api_key), Depends(rate_limit_dependency)])

_service = AIChatService()


@router.post(
    "",
    response_model=ChatSessionResponse,
    status_code=status.HTTP_200_OK,
    summary="Send a chat message",
)
async def send_message(
    body: ChatMessageCreate,
    db: AsyncSession = Depends(get_db),
) -> ChatSessionResponse:
    """Send a user message to the AI assistant and receive a response.

    Optionally provide a ``session_id`` to continue an existing conversation.
    """
    try:
        session_response, _ = await _service.chat(
            content=body.content,
            session_id=body.session_id,
            db=db,
        )
        return session_response
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Chat service error: {exc}",
        )


@router.get(
    "/sessions",
    response_model=list[ChatSessionListItem],
    summary="List chat sessions",
)
async def list_sessions(
    db: AsyncSession = Depends(get_db),
) -> list[ChatSessionListItem]:
    """Return all chat sessions ordered by most recent first."""
    return await _service.list_sessions(db)


@router.get(
    "/sessions/{session_id}",
    response_model=ChatSessionResponse,
    summary="Get chat session",
)
async def get_session(
    session_id: str,
    db: AsyncSession = Depends(get_db),
) -> ChatSessionResponse:
    """Return a single chat session with its full message history."""
    try:
        return await _service.get_session(session_id, db)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))


@router.delete(
    "/sessions/{session_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete chat session",
)
async def delete_session(
    session_id: str,
    db: AsyncSession = Depends(get_db),
) -> None:
    """Delete a chat session and all its messages."""
    try:
        await _service.delete_session(session_id, db)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))
