"""
Journal entry API endpoints.

POST /journal/generate            – Generate journal entry from invoice data
POST /journal/generate-from-text  – Generate from free-text description
GET  /journal/{id}                – Get entry by ID
GET  /journals                    – List all journal entries
"""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.rate_limiter import rate_limit_dependency
from app.core.security import require_api_key
from app.db.session import get_db
from app.models.invoice import Invoice
from app.models.journal import JournalEntry
from app.schemas.invoice import InvoiceExtraction
from app.schemas.journal import (
    JournalEntryCreate,
    JournalEntryResponse,
    JournalLine,
    JournalListItem,
)
from app.services.journal_generator import JournalGeneratorService

router = APIRouter(dependencies=[Depends(require_api_key), Depends(rate_limit_dependency)])

_service = JournalGeneratorService()


@router.post(
    "/generate",
    response_model=JournalEntryResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Generate journal entry from invoice",
)
async def generate_from_invoice(
    body: JournalEntryCreate,
    db: AsyncSession = Depends(get_db),
) -> JournalEntryResponse:
    """Generate a double-entry journal entry from an existing invoice.

    Requires ``invoice_id`` to be set in the request body.
    """
    if not body.invoice_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="invoice_id is required for this endpoint. Use /generate-from-text for text-based generation.",
        )

    try:
        inv = await db.get(Invoice, uuid.UUID(body.invoice_id))
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid invoice_id UUID"
        )

    if inv is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Invoice not found"
        )

    extraction = InvoiceExtraction(
        vendor_name=inv.vendor_name,
        invoice_number=inv.invoice_number,
        gst_number=inv.gst_number,
        invoice_date=inv.invoice_date.isoformat() if inv.invoice_date else None,
        tax=float(inv.tax_amount),
        subtotal=float(inv.subtotal),
        grand_total=float(inv.grand_total),
        confidence=1.0,
    )

    try:
        return await _service.generate(
            extraction=extraction,
            invoice_id=body.invoice_id,
            db=db,
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Journal generation failed: {exc}",
        )


@router.post(
    "/generate-from-text",
    response_model=JournalEntryResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Generate journal entry from text",
)
async def generate_from_text(
    body: JournalEntryCreate,
    db: AsyncSession = Depends(get_db),
) -> JournalEntryResponse:
    """Generate a double-entry journal entry from a free-text description."""
    try:
        return await _service.generate_from_description(
            description=body.description,
            invoice_id=body.invoice_id,
            db=db,
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Journal generation failed: {exc}",
        )


@router.get(
    "/{entry_id}",
    response_model=JournalEntryResponse,
    summary="Get journal entry by ID",
)
async def get_journal_entry(
    entry_id: str,
    db: AsyncSession = Depends(get_db),
) -> JournalEntryResponse:
    """Retrieve a journal entry by its ID."""
    try:
        entry = await db.get(JournalEntry, uuid.UUID(entry_id))
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid UUID"
        )

    if entry is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Journal entry not found"
        )

    lines = [
        JournalLine(account=e["account"], type=e["type"], amount=e["amount"])
        for e in (entry.entries or [])
    ]
    return JournalEntryResponse(
        id=entry.id,
        description=entry.description,
        entries=lines,
        created_at=entry.created_at,
    )


@router.get(
    "s",
    response_model=list[JournalListItem],
    summary="List all journal entries",
)
async def list_journal_entries(
    db: AsyncSession = Depends(get_db),
) -> list[JournalListItem]:
    """Return all journal entries, most recent first."""
    stmt = select(JournalEntry).order_by(JournalEntry.created_at.desc())
    result = await db.execute(stmt)
    entries = result.scalars().all()
    return [
        JournalListItem(
            id=e.id,
            description=e.description,
            entry_count=len(e.entries) if e.entries else 0,
            created_at=e.created_at,
        )
        for e in entries
    ]
