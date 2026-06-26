"""
Document RAG (Retrieval-Augmented Generation) service.

Handles:
- Uploading PDFs → chunking → embedding → ChromaDB storage
- Querying documents → retrieving relevant chunks → Claude-generated answer with citations
"""

from __future__ import annotations

import hashlib
import uuid
from pathlib import Path

import chromadb
import fitz  # PyMuPDF
from langchain_anthropic import ChatAnthropic
from langchain_core.messages import HumanMessage, SystemMessage
from langchain_text_splitters import RecursiveCharacterTextSplitter
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings, get_settings
from app.core.logging import get_logger
from app.models.document import Document
from app.models.history import ActivityLog
from app.schemas.document import (
    Citation,
    DocumentQueryResponse,
    DocumentUploadResponse,
)

logger = get_logger(__name__)

RAG_SYSTEM_PROMPT = """You are a precise document analysis assistant. Answer the user's question based ONLY on the provided document excerpts.

Rules:
1. Only use information from the provided context to answer.
2. If the context does not contain enough information to fully answer the question, say so explicitly.
3. Reference specific parts of the context in your answer.
4. Be concise but thorough.
5. If citing numbers, dates, or specific facts, quote them exactly as they appear in the context.
"""


class DocumentRAGService:
    """Manages document upload, chunking, embedding, and retrieval with ChromaDB."""

    def __init__(self, settings: Settings | None = None) -> None:
        self._settings = settings or get_settings()
        self._llm = ChatAnthropic(
            model=self._settings.AI_MODEL,
            anthropic_api_key=self._settings.ANTHROPIC_API_KEY,
            max_tokens=4096,
            temperature=0.1,
        )
        self._text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=1000,
            chunk_overlap=200,
            length_function=len,
            separators=["\n\n", "\n", ". ", " ", ""],
        )

        # Connect to ChromaDB (HTTP client for production, ephemeral for tests)
        try:
            self._chroma = chromadb.HttpClient(
                host=self._settings.CHROMA_URL.replace("http://", "").split(":")[0],
                port=int(
                    self._settings.CHROMA_URL.replace("http://", "").split(":")[-1]
                ),
            )
            logger.info("chromadb_connected", url=self._settings.CHROMA_URL)
        except Exception:
            logger.warning("chromadb_fallback_ephemeral")
            self._chroma = chromadb.Client()

    def _extract_text_from_pdf(self, pdf_bytes: bytes) -> list[dict[str, str | int]]:
        """Extract text from each page of a PDF.

        Returns a list of dicts with ``text`` and ``page`` keys.
        """
        pages: list[dict[str, str | int]] = []
        doc = fitz.open(stream=pdf_bytes, filetype="pdf")
        for page_num in range(len(doc)):
            page = doc.load_page(page_num)
            text = page.get_text("text")
            if text.strip():
                pages.append({"text": text, "page": page_num + 1})
        doc.close()
        return pages

    def _collection_name(self, doc_id: str) -> str:
        """Generate a valid ChromaDB collection name from a document ID."""
        # ChromaDB requires collection names between 3-63 chars, starting with letter
        return f"doc_{doc_id.replace('-', '')[:50]}"

    async def upload(
        self,
        file_bytes: bytes,
        file_name: str,
        content_type: str,
        db: AsyncSession,
    ) -> DocumentUploadResponse:
        """Upload a document, split into chunks, and store embeddings.

        Args:
            file_bytes: Raw file content.
            file_name: Original filename.
            content_type: MIME type.
            db: Active database session.

        Returns:
            DocumentUploadResponse with chunk count and metadata.
        """
        # ── Extract text ─────────────────────────────────────────────────
        if content_type == "application/pdf":
            pages = self._extract_text_from_pdf(file_bytes)
        else:
            # Treat as plain text
            pages = [{"text": file_bytes.decode("utf-8", errors="replace"), "page": 1}]

        if not pages:
            raise ValueError("Could not extract any text from the uploaded document.")

        # ── Chunk the text ───────────────────────────────────────────────
        all_chunks: list[dict] = []
        for page_info in pages:
            text = str(page_info["text"])
            page_num = int(page_info["page"])
            chunks = self._text_splitter.split_text(text)
            for i, chunk in enumerate(chunks):
                all_chunks.append(
                    {
                        "text": chunk,
                        "page": page_num,
                        "chunk_index": len(all_chunks),
                    }
                )

        # ── Create DB record ─────────────────────────────────────────────
        doc = Document(
            filename=file_name,
            file_type=content_type,
            file_size=len(file_bytes),
            chunk_count=len(all_chunks),
            collection_name="",  # Will be set after flush gives us the ID
        )
        db.add(doc)
        await db.flush()

        collection_name = self._collection_name(str(doc.id))
        doc.collection_name = collection_name

        # ── Store in ChromaDB ────────────────────────────────────────────
        collection = self._chroma.get_or_create_collection(
            name=collection_name,
            metadata={"document_id": str(doc.id), "filename": file_name},
        )

        chunk_ids = [
            f"{doc.id}_chunk_{c['chunk_index']}" for c in all_chunks
        ]
        chunk_texts = [c["text"] for c in all_chunks]
        chunk_metadatas = [
            {"page": c["page"], "chunk_index": c["chunk_index"]}
            for c in all_chunks
        ]

        # ChromaDB add (uses its default embedding function)
        collection.add(
            ids=chunk_ids,
            documents=chunk_texts,
            metadatas=chunk_metadatas,
        )

        # ── Log activity ────────────────────────────────────────────────
        db.add(
            ActivityLog(
                activity_type="document",
                title=f"Document uploaded: {file_name}",
                description=f"{len(all_chunks)} chunks indexed",
                metadata_json={
                    "document_id": str(doc.id),
                    "chunk_count": len(all_chunks),
                },
            )
        )
        await db.flush()

        logger.info(
            "document_uploaded",
            document_id=str(doc.id),
            filename=file_name,
            chunk_count=len(all_chunks),
        )

        return DocumentUploadResponse(
            id=doc.id,
            filename=file_name,
            chunk_count=len(all_chunks),
            created_at=doc.created_at,
        )

    async def query(
        self,
        query_text: str,
        document_id: str | None,
        db: AsyncSession,
    ) -> DocumentQueryResponse:
        """Query documents and return an AI-generated answer with citations.

        Args:
            query_text: User's natural-language question.
            document_id: Optional UUID to scope query to a single document.
            db: Active database session.

        Returns:
            DocumentQueryResponse with answer and cited chunks.
        """
        # ── Determine which collections to search ────────────────────────
        if document_id:
            doc = await db.get(Document, uuid.UUID(document_id))
            if doc is None:
                raise ValueError(f"Document {document_id} not found")
            collection_names = [doc.collection_name]
        else:
            # Search all collections
            from sqlalchemy import select

            stmt = select(Document.collection_name)
            result = await db.execute(stmt)
            collection_names = [row[0] for row in result.all()]

        if not collection_names:
            return DocumentQueryResponse(
                answer="No documents have been uploaded yet. Please upload a document first.",
                citations=[],
            )

        # ── Retrieve relevant chunks ─────────────────────────────────────
        all_results: list[dict] = []
        for coll_name in collection_names:
            try:
                collection = self._chroma.get_collection(name=coll_name)
                results = collection.query(
                    query_texts=[query_text],
                    n_results=min(5, collection.count()) if collection.count() > 0 else 1,
                )
                if results and results["documents"]:
                    for i, doc_text in enumerate(results["documents"][0]):
                        metadata = (
                            results["metadatas"][0][i]
                            if results["metadatas"]
                            else {}
                        )
                        distance = (
                            results["distances"][0][i]
                            if results.get("distances")
                            else 0.0
                        )
                        # Convert distance to similarity score (0-1)
                        score = max(0.0, 1.0 - distance)
                        all_results.append(
                            {
                                "text": doc_text,
                                "page": metadata.get("page"),
                                "score": score,
                            }
                        )
            except Exception as exc:
                logger.warning(
                    "chromadb_query_error",
                    collection=coll_name,
                    error=str(exc),
                )

        # Sort by relevance and take top results
        all_results.sort(key=lambda r: r["score"], reverse=True)
        top_results = all_results[:8]

        if not top_results:
            return DocumentQueryResponse(
                answer="No relevant content found in the uploaded documents for your query.",
                citations=[],
            )

        # ── Build context for Claude ─────────────────────────────────────
        context_parts = []
        for i, r in enumerate(top_results, 1):
            page_info = f" (Page {r['page']})" if r["page"] else ""
            context_parts.append(f"[Excerpt {i}{page_info}]:\n{r['text']}")
        context = "\n\n".join(context_parts)

        prompt = f"""Based on the following document excerpts, answer the user's question.

--- DOCUMENT EXCERPTS ---
{context}
--- END EXCERPTS ---

User's question: {query_text}

Provide a clear, comprehensive answer based on the excerpts above."""

        logger.info(
            "document_query",
            query=query_text[:100],
            result_count=len(top_results),
        )

        response = await self._llm.ainvoke(
            [
                SystemMessage(content=RAG_SYSTEM_PROMPT),
                HumanMessage(content=prompt),
            ]
        )

        answer = (
            response.content
            if isinstance(response.content, str)
            else str(response.content)
        )

        citations = [
            Citation(
                content=r["text"][:500],
                page=r["page"],
                score=round(r["score"], 4),
            )
            for r in top_results
        ]

        return DocumentQueryResponse(answer=answer, citations=citations)

    async def delete_document(
        self,
        document_id: str,
        db: AsyncSession,
    ) -> None:
        """Delete a document and its ChromaDB collection.

        Args:
            document_id: UUID of the document to delete.
            db: Active database session.
        """
        doc = await db.get(Document, uuid.UUID(document_id))
        if doc is None:
            raise ValueError(f"Document {document_id} not found")

        # Remove ChromaDB collection
        try:
            self._chroma.delete_collection(name=doc.collection_name)
        except Exception as exc:
            logger.warning(
                "chromadb_delete_error",
                collection=doc.collection_name,
                error=str(exc),
            )

        await db.delete(doc)
        logger.info("document_deleted", document_id=document_id)
