"""
Pydantic v2 schemas for financial ratio analysis.
"""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field


class FinancialDataInput(BaseModel):
    """Raw financial figures submitted for ratio analysis."""

    revenue: float = Field(..., ge=0)
    net_income: float
    total_assets: float = Field(..., gt=0)
    total_liabilities: float = Field(..., ge=0)
    current_assets: float = Field(..., ge=0)
    current_liabilities: float = Field(..., ge=0)
    inventory: float = Field(default=0.0, ge=0)
    shareholders_equity: float = Field(..., gt=0)
    interest_expense: float = Field(default=0.0, ge=0)
    ebit: float = 0.0


class RatioResult(BaseModel):
    """A single computed financial ratio with AI interpretation."""

    name: str
    value: float
    interpretation: str
    status: Literal["good", "warning", "critical"]


class RatioAnalysisResponse(BaseModel):
    """Complete ratio analysis response."""

    ratios: list[RatioResult]
    summary: str
