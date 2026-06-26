"""
Document RAG API endpoints.

POST   /documents/upload   – Upload a document for RAG
POST   /documents/query    – Query uploaded documents
GET    /documents          – List all documents
DELETE /documents/{id}     – Delete a document
"""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.rate_limiter import rate_limit_dependency
from app.core.security import require_api_key
from app.db.session import get_db
from app.models.document import Document
from app.schemas.document import (
    DocumentListItem,
    DocumentQueryRequest,
    DocumentQueryResponse,
    DocumentUploadResponse,
)
from app.services.document_rag import DocumentRAGService

router = APIRouter(dependencies=[Depends(require_api_key), Depends(rate_limit_dependency)])

_service = DocumentRAGService()

_ALLOWED_TYPES = {
    "application/pdf",
    "text/plain",
    "text/markdown",
    "text/csv",
}


@router.post(
    "/upload",
    response_model=DocumentUploadResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Upload a document",
)
async def upload_document(
    file: UploadFile = File(..., description="PDF or text document"),
    db: AsyncSession = Depends(get_db),
) -> DocumentUploadResponse:
    """Upload a document for chunking, embedding, and RAG querying."""
    if file.content_type not in _ALLOWED_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file type: {file.content_type}. Allowed: {', '.join(_ALLOWED_TYPES)}",
        )

    file_bytes = await file.read()
    if not file_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )

    try:
        return await _service.upload(
            file_bytes=file_bytes,
            file_name=file.filename or "document",
            content_type=file.content_type or "application/octet-stream",
            db=db,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Document upload failed: {exc}",
        )


@router.post(
    "/query",
    response_model=DocumentQueryResponse,
    summary="Query documents",
)
async def query_documents(
    body: DocumentQueryRequest,
    db: AsyncSession = Depends(get_db),
) -> DocumentQueryResponse:
    """Ask a question and get an AI-generated answer with citations from uploaded documents."""
    try:
        return await _service.query(
            query_text=body.query,
            document_id=body.document_id,
            db=db,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Document query failed: {exc}",
        )


@router.get(
    "",
    response_model=list[DocumentListItem],
    summary="List all documents",
)
async def list_documents(
    db: AsyncSession = Depends(get_db),
) -> list[DocumentListItem]:
    """Return all uploaded documents, most recent first."""
    stmt = select(Document).order_by(Document.created_at.desc())
    result = await db.execute(stmt)
    docs = result.scalars().all()
    return [DocumentListItem.model_validate(d) for d in docs]


@router.delete(
    "/{document_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a document",
)
async def delete_document(
    document_id: str,
    db: AsyncSession = Depends(get_db),
) -> None:
    """Delete a document and its ChromaDB embeddings."""
    try:
        await _service.delete_document(document_id, db)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)
        )
