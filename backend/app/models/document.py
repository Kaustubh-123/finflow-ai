"""
ORM model for documents uploaded for RAG (Retrieval-Augmented Generation).
"""

from __future__ import annotations

from sqlalchemy import BigInteger, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class Document(Base):
    """Metadata for a document that has been chunked and embedded in ChromaDB."""

    __tablename__ = "documents"

    filename: Mapped[str] = mapped_column(String(255), nullable=False)
    file_type: Mapped[str] = mapped_column(String(50), nullable=False)
    file_size: Mapped[int] = mapped_column(BigInteger, nullable=False, default=0)
    chunk_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    collection_name: Mapped[str] = mapped_column(
        String(255), nullable=False, index=True
    )

    def __repr__(self) -> str:
        return (
            f"<Document id={self.id!s} filename={self.filename!r} "
            f"chunks={self.chunk_count}>"
        )
