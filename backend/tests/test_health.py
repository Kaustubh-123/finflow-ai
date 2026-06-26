"""
Health-check endpoint test.

Uses ``httpx.AsyncClient`` to test the ``/health`` endpoint without
starting a full server.
"""

from __future__ import annotations

import pytest
from httpx import ASGITransport, AsyncClient

from app.main import app


@pytest.mark.asyncio
async def test_health_endpoint_returns_200() -> None:
    """GET /health should return 200 with status=healthy."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/health")

    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert "version" in data


@pytest.mark.asyncio
async def test_health_endpoint_contains_version() -> None:
    """GET /health should include the API version string."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/health")

    data = response.json()
    assert data["version"] == "1.0.0"


@pytest.mark.asyncio
async def test_openapi_docs_accessible() -> None:
    """GET /openapi.json should return a valid OpenAPI schema."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/openapi.json")

    assert response.status_code == 200
    data = response.json()
    assert data["info"]["title"] == "FinFlow AI API"
    assert data["info"]["version"] == "1.0.0"
