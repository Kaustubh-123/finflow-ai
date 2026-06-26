"""
Aggregated API router – mounts all v1 endpoint groups under ``/api/v1``.
"""

from fastapi import APIRouter

from app.api.v1 import (
    chat,
    dashboard,
    documents,
    history,
    invoice,
    journal,
    ratios,
    sap,
)

api_router = APIRouter(prefix="/api/v1")

api_router.include_router(chat.router, prefix="/chat", tags=["Chat"])
api_router.include_router(sap.router, prefix="/sap", tags=["SAP Assistant"])
api_router.include_router(invoice.router, prefix="/invoice", tags=["Invoice"])
api_router.include_router(journal.router, prefix="/journal", tags=["Journal"])
api_router.include_router(ratios.router, prefix="/ratios", tags=["Ratios"])
api_router.include_router(documents.router, prefix="/documents", tags=["Documents"])
api_router.include_router(dashboard.router, prefix="/dashboard", tags=["Dashboard"])
api_router.include_router(history.router, prefix="/history", tags=["History"])
