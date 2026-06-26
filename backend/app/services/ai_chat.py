"""
AI Chat service – conversational finance assistant powered by Claude.

Uses LangChain's ChatAnthropic wrapper to maintain conversation context
and generate expert-level responses on accounting, SAP FICO, GST, TDS,
IFRS, and Indian Accounting Standards.
"""

from __future__ import annotations

import uuid
from datetime import datetime, timezone

from langchain_anthropic import ChatAnthropic
from langchain_core.messages import AIMessage, HumanMessage, SystemMessage
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings, get_settings
from app.core.logging import get_logger
from app.models.chat import ChatMessage, ChatSession
from app.models.history import ActivityLog
from app.schemas.chat import (
    ChatMessageResponse,
    ChatSessionListItem,
    ChatSessionResponse,
)

logger = get_logger(__name__)

SYSTEM_PROMPT = """You are FinFlow AI — an expert finance assistant with deep knowledge of:

• Accounting principles (double-entry bookkeeping, accrual vs cash basis)
• SAP FICO module (Financial Accounting & Controlling)
  – T-Codes, configuration, master data, posting procedures
• Indian taxation: GST (CGST/SGST/IGST), TDS, Income Tax
• International Financial Reporting Standards (IFRS)
• Indian Accounting Standards (Ind AS)
• Financial ratio analysis and interpretation
• Journal entry preparation and review
• Invoice processing and verification

Guidelines:
1. Always provide accurate, actionable information.
2. When discussing tax or legal matters, note that users should consult a qualified CA/tax professional for final advice.
3. Use concrete examples with INR amounts where helpful.
4. Format responses with markdown for readability.
5. If you are unsure about a specific regulation or standard, say so clearly.
"""


class AIChatService:
    """Manages AI-powered chat conversations with persistent history."""

    def __init__(self, settings: Settings | None = None) -> None:
        self._settings = settings or get_settings()
        self._llm = ChatAnthropic(
            model=self._settings.AI_MODEL,
            anthropic_api_key=self._settings.ANTHROPIC_API_KEY,
            max_tokens=4096,
            temperature=0.3,
        )

    async def chat(
        self,
        content: str,
        session_id: str | None,
        db: AsyncSession,
    ) -> tuple[ChatSessionResponse, ChatMessageResponse]:
        """Send a user message and return the AI response.

        If *session_id* is ``None`` a new session is created.

        Returns:
            A tuple of (session, assistant_message).
        """
        # ── Resolve or create session ────────────────────────────────────
        if session_id:
            session = await db.get(ChatSession, uuid.UUID(session_id))
            if session is None:
                raise ValueError(f"Chat session {session_id} not found")
        else:
            session = ChatSession(title=content[:80])
            db.add(session)
            await db.flush()

        # ── Persist user message ─────────────────────────────────────────
        user_msg = ChatMessage(
            session_id=session.id,
            role="user",
            content=content,
        )
        db.add(user_msg)
        await db.flush()

        # ── Build LangChain message list from history ────────────────────
        stmt = (
            select(ChatMessage)
            .where(ChatMessage.session_id == session.id)
            .order_by(ChatMessage.created_at)
        )
        result = await db.execute(stmt)
        history_rows = result.scalars().all()

        lc_messages: list[SystemMessage | HumanMessage | AIMessage] = [
            SystemMessage(content=SYSTEM_PROMPT),
        ]
        for msg in history_rows:
            if msg.role == "user":
                lc_messages.append(HumanMessage(content=msg.content))
            else:
                lc_messages.append(AIMessage(content=msg.content))

        # ── Invoke LLM ──────────────────────────────────────────────────
        logger.info(
            "ai_chat_invoke",
            session_id=str(session.id),
            history_len=len(lc_messages),
        )
        ai_response = await self._llm.ainvoke(lc_messages)
        assistant_content = (
            ai_response.content
            if isinstance(ai_response.content, str)
            else str(ai_response.content)
        )

        # ── Persist assistant message ────────────────────────────────────
        assistant_msg = ChatMessage(
            session_id=session.id,
            role="assistant",
            content=assistant_content,
        )
        db.add(assistant_msg)

        # ── Log activity ────────────────────────────────────────────────
        db.add(
            ActivityLog(
                activity_type="chat",
                title=f"Chat: {content[:60]}",
                description=assistant_content[:200],
                metadata_json={"session_id": str(session.id)},
            )
        )
        await db.flush()

        # ── Build response schemas ───────────────────────────────────────
        assistant_response = ChatMessageResponse(
            role="assistant",
            content=assistant_content,
            created_at=assistant_msg.created_at,
        )
        session_response = ChatSessionResponse(
            id=session.id,
            title=session.title,
            messages=[
                ChatMessageResponse(
                    role=m.role, content=m.content, created_at=m.created_at
                )
                for m in history_rows
            ]
            + [assistant_response],
            created_at=session.created_at,
        )
        return session_response, assistant_response

    async def list_sessions(self, db: AsyncSession) -> list[ChatSessionListItem]:
        """Return all chat sessions ordered by most recent first."""
        stmt = select(ChatSession).order_by(ChatSession.updated_at.desc())
        result = await db.execute(stmt)
        sessions = result.scalars().all()
        return [ChatSessionListItem.model_validate(s) for s in sessions]

    async def get_session(
        self, session_id: str, db: AsyncSession
    ) -> ChatSessionResponse:
        """Return a single session with all its messages."""
        session = await db.get(ChatSession, uuid.UUID(session_id))
        if session is None:
            raise ValueError(f"Chat session {session_id} not found")
        return ChatSessionResponse.model_validate(session)

    async def delete_session(self, session_id: str, db: AsyncSession) -> None:
        """Delete a chat session and all its messages."""
        session = await db.get(ChatSession, uuid.UUID(session_id))
        if session is None:
            raise ValueError(f"Chat session {session_id} not found")
        await db.delete(session)
        logger.info("chat_session_deleted", session_id=session_id)
