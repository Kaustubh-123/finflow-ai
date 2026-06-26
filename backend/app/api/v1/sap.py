"""
SAP assistant API endpoints.

POST /sap/query   – Query the SAP assistant
GET  /sap/tcodes  – List all supported T-Codes
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.rate_limiter import rate_limit_dependency
from app.core.security import require_api_key
from app.schemas.sap import SAPQueryRequest, SAPQueryResponse, SAPTCode
from app.services.sap_assistant import SAPAssistantService

router = APIRouter(dependencies=[Depends(require_api_key), Depends(rate_limit_dependency)])

_service = SAPAssistantService()


@router.post(
    "/query",
    response_model=SAPQueryResponse,
    summary="Query SAP assistant",
)
async def query_sap(
    body: SAPQueryRequest,
) -> SAPQueryResponse:
    """Ask a natural-language question about SAP FICO transactions."""
    try:
        return await _service.query(body.query)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"SAP assistant error: {exc}",
        )


@router.get(
    "/tcodes",
    response_model=list[SAPTCode],
    summary="List supported T-Codes",
)
async def list_tcodes() -> list[SAPTCode]:
    """Return all SAP T-Codes in the knowledge base."""
    return _service.list_tcodes()
