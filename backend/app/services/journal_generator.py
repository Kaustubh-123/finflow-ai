"""
Journal entry generator service.

Produces double-entry bookkeeping journal entries from invoice data
or free-text descriptions using Claude.
"""

from __future__ import annotations

import json
import uuid

from langchain_anthropic import ChatAnthropic
from langchain_core.messages import HumanMessage, SystemMessage
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings, get_settings
from app.core.logging import get_logger
from app.models.history import ActivityLog
from app.models.invoice import Invoice
from app.models.journal import JournalEntry
from app.schemas.invoice import InvoiceExtraction
from app.schemas.journal import JournalEntryResponse, JournalLine

logger = get_logger(__name__)

JOURNAL_SYSTEM_PROMPT = """You are an expert accountant specializing in Indian accounting standards (Ind AS) and GST.

When given invoice data or a transaction description, generate proper double-entry journal entries.

Rules:
1. Every journal entry MUST balance — total debits MUST equal total credits.
2. Use standard Indian chart-of-accounts naming conventions.
3. For GST transactions, split tax into CGST and SGST (intra-state) or use IGST (inter-state). Default to CGST+SGST if state is unclear.
4. Include all relevant accounts (Purchase A/c, Input GST, Vendor/Creditor A/c, etc.).
5. Use precise amounts — do not round unless the source data is rounded.

Return ONLY valid JSON in this format:
{
  "description": "Brief description of the journal entry",
  "entries": [
    {"account": "Account Name", "type": "debit", "amount": 0.00},
    {"account": "Account Name", "type": "credit", "amount": 0.00}
  ]
}
"""


class JournalGeneratorService:
    """Generates double-entry journal entries using AI."""

    def __init__(self, settings: Settings | None = None) -> None:
        self._settings = settings or get_settings()
        self._llm = ChatAnthropic(
            model=self._settings.AI_MODEL,
            anthropic_api_key=self._settings.ANTHROPIC_API_KEY,
            max_tokens=2048,
            temperature=0.1,
        )

    async def generate(
        self,
        extraction: InvoiceExtraction,
        invoice_id: str | None,
        db: AsyncSession,
    ) -> JournalEntryResponse:
        """Generate a journal entry from invoice extraction data.

        Args:
            extraction: Structured invoice data extracted by the analyzer.
            invoice_id: Optional UUID linking back to the stored Invoice.
            db: Active database session.

        Returns:
            JournalEntryResponse with the generated debit/credit lines.
        """
        prompt = f"""Generate journal entries for the following invoice:

Vendor: {extraction.vendor_name}
Invoice Number: {extraction.invoice_number}
GST Number: {extraction.gst_number or 'Not provided'}
Date: {extraction.invoice_date or 'Not provided'}
Subtotal: ₹{extraction.subtotal:,.2f}
Tax (GST): ₹{extraction.tax:,.2f}
Grand Total: ₹{extraction.grand_total:,.2f}

Create the proper double-entry journal entries for recording this purchase invoice.
Return ONLY valid JSON."""

        return await self._generate_from_prompt(
            prompt=prompt,
            invoice_id=invoice_id,
            default_description=f"Purchase from {extraction.vendor_name} — Invoice #{extraction.invoice_number}",
            db=db,
        )

    async def generate_from_description(
        self,
        description: str,
        invoice_id: str | None,
        db: AsyncSession,
    ) -> JournalEntryResponse:
        """Generate a journal entry from a free-text description.

        Args:
            description: Natural language description of the transaction.
            invoice_id: Optional UUID linking to a stored Invoice.
            db: Active database session.

        Returns:
            JournalEntryResponse with the generated debit/credit lines.
        """
        prompt = f"""Generate journal entries for the following transaction:

{description}

Create the proper double-entry journal entries. Ensure debits equal credits.
Return ONLY valid JSON."""

        return await self._generate_from_prompt(
            prompt=prompt,
            invoice_id=invoice_id,
            default_description=description[:200],
            db=db,
        )

    async def _generate_from_prompt(
        self,
        prompt: str,
        invoice_id: str | None,
        default_description: str,
        db: AsyncSession,
    ) -> JournalEntryResponse:
        """Core generation logic shared by both public methods."""
        logger.info("journal_generate_start", invoice_id=invoice_id)

        response = await self._llm.ainvoke(
            [
                SystemMessage(content=JOURNAL_SYSTEM_PROMPT),
                HumanMessage(content=prompt),
            ]
        )

        response_text = (
            response.content
            if isinstance(response.content, str)
            else str(response.content)
        )

        # ── Parse response ───────────────────────────────────────────────
        description, entries = self._parse_journal(response_text, default_description)

        # ── Persist to database ──────────────────────────────────────────
        inv_uuid = uuid.UUID(invoice_id) if invoice_id else None
        journal = JournalEntry(
            invoice_id=inv_uuid,
            description=description,
            entries=[e.model_dump() for e in entries],
        )
        db.add(journal)

        # ── Log activity ────────────────────────────────────────────────
        total_debit = sum(e.amount for e in entries if e.type == "debit")
        db.add(
            ActivityLog(
                activity_type="journal",
                title=f"Journal entry: {description[:60]}",
                description=f"{len(entries)} lines, total debit ₹{total_debit:,.2f}",
                metadata_json={
                    "journal_id": str(journal.id),
                    "line_count": len(entries),
                },
            )
        )
        await db.flush()

        logger.info(
            "journal_generated",
            journal_id=str(journal.id),
            line_count=len(entries),
        )

        return JournalEntryResponse(
            id=journal.id,
            description=description,
            entries=entries,
            created_at=journal.created_at,
        )

    def _parse_journal(
        self, text: str, fallback_description: str
    ) -> tuple[str, list[JournalLine]]:
        """Parse the LLM JSON into a description and list of journal lines."""
        try:
            clean = text.strip()
            if clean.startswith("```"):
                clean = clean.split("\n", 1)[1]
            if clean.endswith("```"):
                clean = clean.rsplit("```", 1)[0]
            clean = clean.strip()

            data = json.loads(clean)
            description = data.get("description", fallback_description)
            raw_entries = data.get("entries", [])
            entries = [
                JournalLine(
                    account=e["account"],
                    type=e["type"],
                    amount=float(e["amount"]),
                )
                for e in raw_entries
                if e.get("account") and e.get("type") and e.get("amount")
            ]

            if not entries:
                raise ValueError("No valid entries parsed")

            return description, entries
        except (json.JSONDecodeError, KeyError, ValueError, TypeError) as exc:
            logger.warning("journal_parse_failed", error=str(exc))
            # Return a minimal placeholder so the caller always gets a response
            return fallback_description, [
                JournalLine(account="Suspense Account", type="debit", amount=0.01),
                JournalLine(account="Suspense Account", type="credit", amount=0.01),
            ]
