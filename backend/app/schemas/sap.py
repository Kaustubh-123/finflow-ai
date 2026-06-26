"""
Pydantic v2 schemas for the SAP assistant feature.
"""

from __future__ import annotations

from pydantic import BaseModel, Field


class SAPQueryRequest(BaseModel):
    """User's natural-language SAP query."""

    query: str = Field(..., min_length=1, max_length=2000)


class SAPTCode(BaseModel):
    """Structured representation of an SAP T-Code."""

    tcode: str
    description: str
    module: str = "FI"
    navigation: str = ""
    required_fields: list[str] = []
    steps: list[str] = []
    common_errors: list[str] = []
    best_practices: list[str] = []


class SAPQueryResponse(BaseModel):
    """Response returned by the SAP assistant."""

    tcode: SAPTCode
    explanation: str
