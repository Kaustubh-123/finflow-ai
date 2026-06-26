"""
Pydantic v2 schemas for invoice analysis.
"""

from __future__ import annotations

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field


class InvoiceExtraction(BaseModel):
    """Data extracted from a scanned invoice."""

    vendor_name: str = ""
    invoice_number: str = ""
    gst_number: str | None = None
    invoice_date: str | None = None
    tax: float = 0.0
    subtotal: float = 0.0
    grand_total: float = 0.0
    confidence: float = Field(default=0.0, ge=0.0, le=1.0)


class InvoiceResponse(BaseModel):
    """Invoice returned to the client."""

    model_config = {"from_attributes": True}

    id: UUID
    extraction: InvoiceExtraction
    file_name: str
    created_at: datetime


class InvoiceListItem(BaseModel):
    """Lightweight invoice summary for list endpoints."""

    model_config = {"from_attributes": True}

    id: UUID
    vendor_name: str
    invoice_number: str
    grand_total: float
    file_name: str
    created_at: datetime
