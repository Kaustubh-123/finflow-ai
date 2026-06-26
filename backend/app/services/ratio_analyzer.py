"""
Financial ratio analyser service.

Computes standard financial ratios from user-supplied figures, then uses
Claude to generate plain-language interpretations and status indicators.
"""

from __future__ import annotations

import json

from langchain_anthropic import ChatAnthropic
from langchain_core.messages import HumanMessage, SystemMessage

from app.core.config import Settings, get_settings
from app.core.logging import get_logger
from app.schemas.ratios import (
    FinancialDataInput,
    RatioAnalysisResponse,
    RatioResult,
)

logger = get_logger(__name__)

RATIO_SYSTEM_PROMPT = """You are a financial analyst expert. You will be given a set of computed financial ratios. For each ratio, provide:

1. A concise interpretation (1-2 sentences) explaining what the value means for the company
2. A status: "good", "warning", or "critical" based on generally accepted benchmarks

Also provide a brief overall summary (2-3 sentences) of the company's financial health.

Return ONLY valid JSON in this format:
{
  "interpretations": {
    "ratio_name": {
      "interpretation": "...",
      "status": "good|warning|critical"
    }
  },
  "summary": "Overall financial health summary..."
}

Standard benchmarks for reference:
- Current Ratio: >2.0 good, 1.0-2.0 warning, <1.0 critical
- Quick Ratio: >1.0 good, 0.5-1.0 warning, <0.5 critical
- Return on Equity: >15% good, 5-15% warning, <5% critical
- Return on Assets: >10% good, 3-10% warning, <3% critical
- Debt-to-Equity: <1.0 good, 1.0-2.0 warning, >2.0 critical
- Interest Coverage: >3.0 good, 1.5-3.0 warning, <1.5 critical
- Net Profit Margin: >15% good, 5-15% warning, <5% critical
"""


class RatioAnalyzerService:
    """Computes and interprets financial ratios with AI-generated insights."""

    def __init__(self, settings: Settings | None = None) -> None:
        self._settings = settings or get_settings()
        self._llm = ChatAnthropic(
            model=self._settings.AI_MODEL,
            anthropic_api_key=self._settings.ANTHROPIC_API_KEY,
            max_tokens=2048,
            temperature=0.2,
        )

    async def analyze(self, data: FinancialDataInput) -> RatioAnalysisResponse:
        """Compute financial ratios and get AI interpretations.

        Args:
            data: Raw financial figures submitted by the user.

        Returns:
            RatioAnalysisResponse containing computed values, interpretations,
            and status indicators.
        """
        # ── Compute ratios ───────────────────────────────────────────────
        computed = self._compute_ratios(data)

        # ── Ask Claude for interpretations ───────────────────────────────
        ratios_text = "\n".join(
            f"- {name}: {value:.4f}" for name, value in computed.items()
        )
        prompt = f"""Here are the computed financial ratios for a company:

{ratios_text}

Raw data context:
- Revenue: ₹{data.revenue:,.2f}
- Net Income: ₹{data.net_income:,.2f}
- Total Assets: ₹{data.total_assets:,.2f}
- Total Liabilities: ₹{data.total_liabilities:,.2f}
- Shareholders' Equity: ₹{data.shareholders_equity:,.2f}

Provide interpretations and status for each ratio, plus an overall summary.
Return ONLY valid JSON."""

        logger.info("ratio_analysis_start", ratio_count=len(computed))

        response = await self._llm.ainvoke(
            [
                SystemMessage(content=RATIO_SYSTEM_PROMPT),
                HumanMessage(content=prompt),
            ]
        )

        response_text = (
            response.content
            if isinstance(response.content, str)
            else str(response.content)
        )

        # ── Parse AI response ────────────────────────────────────────────
        return self._build_response(computed, response_text)

    def _compute_ratios(self, data: FinancialDataInput) -> dict[str, float]:
        """Calculate all supported financial ratios."""
        ratios: dict[str, float] = {}

        # Liquidity ratios
        if data.current_liabilities > 0:
            ratios["Current Ratio"] = data.current_assets / data.current_liabilities
            ratios["Quick Ratio"] = (
                (data.current_assets - data.inventory) / data.current_liabilities
            )
        else:
            ratios["Current Ratio"] = 0.0
            ratios["Quick Ratio"] = 0.0

        # Working Capital
        ratios["Working Capital"] = data.current_assets - data.current_liabilities

        # Profitability ratios
        if data.shareholders_equity > 0:
            ratios["Return on Equity (ROE)"] = data.net_income / data.shareholders_equity
        else:
            ratios["Return on Equity (ROE)"] = 0.0

        if data.total_assets > 0:
            ratios["Return on Assets (ROA)"] = data.net_income / data.total_assets
        else:
            ratios["Return on Assets (ROA)"] = 0.0

        if data.revenue > 0:
            ratios["Net Profit Margin"] = data.net_income / data.revenue
        else:
            ratios["Net Profit Margin"] = 0.0

        # Leverage ratios
        if data.shareholders_equity > 0:
            ratios["Debt-to-Equity Ratio"] = (
                data.total_liabilities / data.shareholders_equity
            )
        else:
            ratios["Debt-to-Equity Ratio"] = 0.0

        # Coverage ratio
        if data.interest_expense > 0:
            ratios["Interest Coverage Ratio"] = data.ebit / data.interest_expense
        else:
            ratios["Interest Coverage Ratio"] = 0.0

        return ratios

    def _build_response(
        self, computed: dict[str, float], ai_text: str
    ) -> RatioAnalysisResponse:
        """Merge computed ratios with AI interpretations."""
        # Try to parse AI JSON
        interpretations: dict[str, dict] = {}
        summary = "Financial analysis complete. Review individual ratio indicators for details."

        try:
            clean = ai_text.strip()
            if clean.startswith("```"):
                clean = clean.split("\n", 1)[1]
            if clean.endswith("```"):
                clean = clean.rsplit("```", 1)[0]
            clean = clean.strip()

            parsed = json.loads(clean)
            interpretations = parsed.get("interpretations", {})
            summary = parsed.get("summary", summary)
        except (json.JSONDecodeError, ValueError):
            logger.warning("ratio_ai_parse_failed")

        # Build ratio results
        results: list[RatioResult] = []
        for name, value in computed.items():
            interp_data = interpretations.get(name, {})
            interpretation = interp_data.get(
                "interpretation",
                f"{name} is {value:.4f}",
            )
            status_raw = interp_data.get("status", "warning")
            status = (
                status_raw if status_raw in ("good", "warning", "critical") else "warning"
            )
            results.append(
                RatioResult(
                    name=name,
                    value=round(value, 4),
                    interpretation=interpretation,
                    status=status,
                )
            )

        return RatioAnalysisResponse(ratios=results, summary=summary)
