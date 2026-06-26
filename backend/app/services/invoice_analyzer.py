"""
Invoice analyser service – extracts structured data from scanned invoices
using Claude's vision capabilities.

Supports PDF and common image formats (JPEG, PNG, WEBP).
"""

from __future__ import annotations

import base64
import uuid
from datetime import date, datetime, timezone
from decimal import Decimal, InvalidOperation
import json

import fitz  # PyMuPDF
from langchain_anthropic import ChatAnthropic
from langchain_core.messages import HumanMessage, SystemMessage
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings, get_settings
from app.core.logging import get_logger
from app.models.history import ActivityLog
from app.models.invoice import Invoice
from app.schemas.invoice import InvoiceExtraction, InvoiceResponse

logger = get_logger(__name__)

INVOICE_SYSTEM_PROMPT = """You are an expert invoice data extraction system. Analyze the provided invoice image/document and extract the following information with high accuracy:

1. vendor_name - The company or person issuing the invoice
2. invoice_number - The unique invoice identifier
3. gst_number - The GST/GSTIN number (Indian tax ID), null if not present
4. invoice_date - Date in YYYY-MM-DD format
5. tax - Total tax amount (GST/VAT) as a number
6. subtotal - Subtotal before tax as a number
7. grand_total - Total amount including tax as a number
8. confidence - Your confidence in the extraction from 0.0 to 1.0

Return ONLY valid JSON in this exact format:
{
  "vendor_name": "...",
  "invoice_number": "...",
  "gst_number": "...",
  "invoice_date": "YYYY-MM-DD",
  "tax": 0.0,
  "subtotal": 0.0,
  "grand_total": 0.0,
  "confidence": 0.95
}

If a field is not visible or unclear, use empty string for text fields and 0.0 for numeric fields, and lower your confidence score accordingly.
"""


class InvoiceAnalyzerService:
    """Extracts structured invoice data from PDFs and images using Claude vision."""

    def __init__(self, settings: Settings | None = None) -> None:
        self._settings = settings or get_settings()
        self._llm = ChatAnthropic(
            model=self._settings.AI_MODEL,
            anthropic_api_key=self._settings.ANTHROPIC_API_KEY,
            max_tokens=2048,
            temperature=0.0,
        )

    def _pdf_to_images(self, pdf_bytes: bytes) -> list[str]:
        """Convert PDF pages to base64-encoded PNG images."""
        images: list[str] = []
        doc = fitz.open(stream=pdf_bytes, filetype="pdf")
        for page_num in range(min(len(doc), 5)):  # limit to first 5 pages
            page = doc.load_page(page_num)
            pix = page.get_pixmap(dpi=200)
            img_bytes = pix.tobytes("png")
            images.append(base64.standard_b64encode(img_bytes).decode("utf-8"))
        doc.close()
        return images

    async def analyze(
        self,
        file_bytes: bytes,
        content_type: str,
        file_name: str,
        db: AsyncSession,
    ) -> InvoiceResponse:
        """Analyze an uploaded invoice file and persist the extracted data.

        Args:
            file_bytes: Raw bytes of the uploaded file.
            content_type: MIME type (e.g. ``application/pdf``, ``image/jpeg``).
            file_name: Original filename for record keeping.
            db: Active database session.

        Returns:
            InvoiceResponse with the extracted data.
        """
        # ── Prepare image content for Claude ─────────────────────────────
        image_contents: list[dict] = []

        if content_type == "application/pdf":
            b64_images = self._pdf_to_images(file_bytes)
            for img in b64_images:
                image_contents.append(
                    {
                        "type": "image",
                        "source": {
                            "type": "base64",
                            "media_type": "image/png",
                            "data": img,
                        },
                    }
                )
        else:
            # Direct image upload (JPEG, PNG, WEBP)
            media_type = content_type if content_type in (
                "image/jpeg", "image/png", "image/webp", "image/gif"
            ) else "image/png"
            b64 = base64.standard_b64encode(file_bytes).decode("utf-8")
            image_contents.append(
                {
                    "type": "image",
                    "source": {
                        "type": "base64",
                        "media_type": media_type,
                        "data": b64,
                    },
                }
            )

        # Add text instruction after the image(s)
        image_contents.append(
            {
                "type": "text",
                "text": "Extract all invoice data from the image(s) above. Return ONLY valid JSON.",
            }
        )

        logger.info(
            "invoice_analyze_start",
            file_name=file_name,
            content_type=content_type,
            image_count=len(image_contents) - 1,
        )

        # ── Invoke Claude Vision ─────────────────────────────────────────
        response = await self._llm.ainvoke(
            [
                SystemMessage(content=INVOICE_SYSTEM_PROMPT),
                HumanMessage(content=image_contents),
            ]
        )

        response_text = (
            response.content
            if isinstance(response.content, str)
            else str(response.content)
        )

        # ── Parse response ───────────────────────────────────────────────
        extraction = self._parse_extraction(response_text)

        # ── Persist to database ──────────────────────────────────────────
        invoice = Invoice(
            vendor_name=extraction.vendor_name or "Unknown",
            invoice_number=extraction.invoice_number or f"INV-{uuid.uuid4().hex[:8]}",
            gst_number=extraction.gst_number,
            invoice_date=self._parse_date(extraction.invoice_date),
            tax_amount=self._to_decimal(extraction.tax),
            subtotal=self._to_decimal(extraction.subtotal),
            grand_total=self._to_decimal(extraction.grand_total),
            file_name=file_name,
            file_type=content_type,
            raw_text=response_text,
        )
        db.add(invoice)

        # ── Log activity ────────────────────────────────────────────────
        db.add(
            ActivityLog(
                activity_type="invoice",
                title=f"Invoice analyzed: {extraction.vendor_name}",
                description=f"Invoice #{extraction.invoice_number} — ₹{extraction.grand_total:,.2f}",
                metadata_json={
                    "invoice_id": str(invoice.id),
                    "vendor": extraction.vendor_name,
                    "total": extraction.grand_total,
                },
            )
        )
        await db.flush()

        logger.info(
            "invoice_analyzed",
            invoice_id=str(invoice.id),
            vendor=extraction.vendor_name,
            confidence=extraction.confidence,
        )

        return InvoiceResponse(
            id=invoice.id,
            extraction=extraction,
            file_name=file_name,
            created_at=invoice.created_at,
        )

    def _parse_extraction(self, text: str) -> InvoiceExtraction:
        """Parse the LLM JSON response into an InvoiceExtraction schema."""
        try:
            clean = text.strip()
            if clean.startswith("```"):
                clean = clean.split("\n", 1)[1]
            if clean.endswith("```"):
                clean = clean.rsplit("```", 1)[0]
            clean = clean.strip()

            data = json.loads(clean)
            return InvoiceExtraction(
                vendor_name=data.get("vendor_name", ""),
                invoice_number=data.get("invoice_number", ""),
                gst_number=data.get("gst_number"),
                invoice_date=data.get("invoice_date"),
                tax=float(data.get("tax", 0)),
                subtotal=float(data.get("subtotal", 0)),
                grand_total=float(data.get("grand_total", 0)),
                confidence=float(data.get("confidence", 0)),
            )
        except (json.JSONDecodeError, ValueError, TypeError) as exc:
            logger.warning("invoice_parse_failed", error=str(exc))
            return InvoiceExtraction(confidence=0.0)

    @staticmethod
    def _parse_date(date_str: str | None) -> date | None:
        """Safely parse a YYYY-MM-DD date string."""
        if not date_str:
            return None
        try:
            return datetime.strptime(date_str, "%Y-%m-%d").date()
        except ValueError:
            return None

    @staticmethod
    def _to_decimal(value: float) -> Decimal:
        """Convert a float to Decimal(18,2), defaulting to 0.00."""
        try:
            return Decimal(str(value)).quantize(Decimal("0.01"))
        except (InvalidOperation, ValueError):
            return Decimal("0.00")
