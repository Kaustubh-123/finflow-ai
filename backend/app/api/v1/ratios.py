"""
Financial ratio analysis API endpoint.

POST /ratios/analyze – Compute and interpret financial ratios
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.rate_limiter import rate_limit_dependency
from app.core.security import require_api_key
from app.schemas.ratios import FinancialDataInput, RatioAnalysisResponse
from app.services.ratio_analyzer import RatioAnalyzerService

router = APIRouter(dependencies=[Depends(require_api_key), Depends(rate_limit_dependency)])

_service = RatioAnalyzerService()


@router.post(
    "/analyze",
    response_model=RatioAnalysisResponse,
    summary="Analyze financial ratios",
)
async def analyze_ratios(
    body: FinancialDataInput,
) -> RatioAnalysisResponse:
    """Compute standard financial ratios and return AI-generated interpretations."""
    try:
        return await _service.analyze(body)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Ratio analysis failed: {exc}",
        )
