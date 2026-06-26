"""
Invoice API endpoints.

POST /invoice/analyze  – Upload and analyze an invoice
GET  /invoice/{id}     – Get invoice by ID
GET  /invoices         – List all invoices  (mounted at parent level via prefix trick)
"""

from __future__ import annotations

import uuid
from decimal import Decimal

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.rate_limiter import rate_limit_dependency
from app.core.security import require_api_key
from app.db.session import get_db
from app.models.invoice import Invoice
from app.schemas.invoice import InvoiceExtraction, InvoiceListItem, InvoiceResponse
from app.services.invoice_analyzer import InvoiceAnalyzerService

router = APIRouter(dependencies=[Depends(require_api_key), Depends(rate_limit_dependency)])

_service = InvoiceAnalyzerService()

_ALLOWED_TYPES = {
    "application/pdf",
    "image/jpeg",
    "image/png",
    "image/webp",
}


@router.post(
    "/analyze",
    response_model=InvoiceResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Analyze an invoice",
)
async def analyze_invoice(
    file: UploadFile = File(..., description="Invoice PDF or image"),
    db: AsyncSession = Depends(get_db),
) -> InvoiceResponse:
    """Upload a PDF or image of an invoice and extract structured data using AI."""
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
        return await _service.analyze(
            file_bytes=file_bytes,
            content_type=file.content_type or "application/octet-stream",
            file_name=file.filename or "invoice",
            db=db,
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Invoice analysis failed: {exc}",
        )


@router.get(
    "/{invoice_id}",
    response_model=InvoiceResponse,
    summary="Get invoice by ID",
)
async def get_invoice(
    invoice_id: str,
    db: AsyncSession = Depends(get_db),
) -> InvoiceResponse:
    """Retrieve a previously analysed invoice by its ID."""
    try:
        inv = await db.get(Invoice, uuid.UUID(invoice_id))
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid UUID"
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
    return InvoiceResponse(
        id=inv.id,
        extraction=extraction,
        file_name=inv.file_name,
        created_at=inv.created_at,
    )


@router.get(
    "s",
    response_model=list[InvoiceListItem],
    summary="List all invoices",
)
async def list_invoices(
    db: AsyncSession = Depends(get_db),
) -> list[InvoiceListItem]:
    """Return all analysed invoices, most recent first."""
    stmt = select(Invoice).order_by(Invoice.created_at.desc())
    result = await db.execute(stmt)
    invoices = result.scalars().all()
    return [
        InvoiceListItem(
            id=inv.id,
            vendor_name=inv.vendor_name,
            invoice_number=inv.invoice_number,
            grand_total=float(inv.grand_total),
            file_name=inv.file_name,
            created_at=inv.created_at,
        )
        for inv in invoices
    ]
