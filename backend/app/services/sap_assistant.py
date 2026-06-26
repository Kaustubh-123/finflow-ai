"""
SAP FICO assistant service.

Loads a curated T-Code knowledge base from ``data/sap_tcodes.json`` and
combines it with Claude to answer user queries about SAP transactions,
navigation paths, required fields, common errors, and best practices.
"""

from __future__ import annotations

import json
from pathlib import Path

from langchain_anthropic import ChatAnthropic
from langchain_core.messages import HumanMessage, SystemMessage

from app.core.config import Settings, get_settings
from app.core.logging import get_logger
from app.schemas.sap import SAPQueryResponse, SAPTCode

logger = get_logger(__name__)

_DATA_DIR = Path(__file__).resolve().parent.parent.parent / "data"

SAP_SYSTEM_PROMPT = """You are an SAP FICO expert assistant. You help users navigate SAP Financial Accounting and Controlling modules.

When the user asks about an SAP transaction or process, you should:
1. Identify the most relevant T-Code(s)
2. Explain the purpose and when to use it
3. Provide step-by-step navigation
4. List required fields
5. Highlight common errors and how to avoid them
6. Share best practices

If you are given a knowledge base context with T-Code data, prefer that data but enrich it with your own expertise. Always be specific about menu paths and field names.

IMPORTANT: Return your response in the following JSON format:
{
  "tcode": "<T-Code>",
  "description": "<Full description>",
  "module": "<SAP Module like FI, CO, FI-AP etc.>",
  "navigation": "<Menu path>",
  "required_fields": ["field1", "field2"],
  "steps": ["Step 1: ...", "Step 2: ..."],
  "common_errors": ["Error 1: ...", "Error 2: ..."],
  "best_practices": ["Practice 1: ...", "Practice 2: ..."],
  "explanation": "<Detailed natural-language explanation addressing the user query>"
}
"""


class SAPAssistantService:
    """SAP FICO assistant backed by a T-Code knowledge base and Claude."""

    def __init__(self, settings: Settings | None = None) -> None:
        self._settings = settings or get_settings()
        self._llm = ChatAnthropic(
            model=self._settings.AI_MODEL,
            anthropic_api_key=self._settings.ANTHROPIC_API_KEY,
            max_tokens=4096,
            temperature=0.2,
        )
        self._tcodes: dict[str, dict] = {}
        self._load_knowledge_base()

    def _load_knowledge_base(self) -> None:
        """Load SAP T-Code data from the JSON file."""
        kb_path = _DATA_DIR / "sap_tcodes.json"
        if kb_path.exists():
            with open(kb_path, encoding="utf-8") as f:
                data = json.load(f)
            # Index by T-Code for fast lookup
            for entry in data.get("tcodes", []):
                self._tcodes[entry["tcode"].upper()] = entry
            logger.info("sap_kb_loaded", tcode_count=len(self._tcodes))
        else:
            logger.warning("sap_kb_missing", path=str(kb_path))

    def _find_matching_tcodes(self, query: str) -> list[dict]:
        """Simple keyword match to find relevant T-Codes."""
        query_lower = query.lower()
        matches: list[dict] = []

        for tcode, data in self._tcodes.items():
            # Check if the query mentions the T-Code directly
            if tcode.lower() in query_lower:
                matches.append(data)
                continue
            # Check description and keywords
            desc = data.get("description", "").lower()
            if any(word in desc for word in query_lower.split() if len(word) > 3):
                matches.append(data)

        return matches

    def list_tcodes(self) -> list[SAPTCode]:
        """Return all T-Codes in the knowledge base."""
        return [
            SAPTCode(
                tcode=d["tcode"],
                description=d["description"],
                module=d.get("module", "FI"),
                navigation=d.get("navigation", ""),
                required_fields=d.get("required_fields", []),
                steps=d.get("steps", []),
                common_errors=d.get("common_errors", []),
                best_practices=d.get("best_practices", []),
            )
            for d in self._tcodes.values()
        ]

    async def query(self, user_query: str) -> SAPQueryResponse:
        """Process a user query about SAP and return a structured response."""
        matches = self._find_matching_tcodes(user_query)

        # Build context from knowledge base matches
        context = ""
        if matches:
            context = (
                "Here is relevant T-Code data from the knowledge base:\n\n"
                + json.dumps(matches, indent=2)
            )

        prompt = f"""User query: {user_query}

{context}

Based on the user's query and any relevant knowledge base data, provide a comprehensive answer about the most relevant SAP T-Code. Return ONLY valid JSON matching the required format."""

        logger.info("sap_query", query=user_query, kb_matches=len(matches))

        response = await self._llm.ainvoke(
            [
                SystemMessage(content=SAP_SYSTEM_PROMPT),
                HumanMessage(content=prompt),
            ]
        )

        response_text = (
            response.content
            if isinstance(response.content, str)
            else str(response.content)
        )

        # Parse the JSON response from the LLM
        try:
            # Strip markdown code fences if present
            clean = response_text.strip()
            if clean.startswith("```"):
                clean = clean.split("\n", 1)[1]  # remove opening fence line
            if clean.endswith("```"):
                clean = clean.rsplit("```", 1)[0]
            clean = clean.strip()

            parsed = json.loads(clean)
            tcode = SAPTCode(
                tcode=parsed.get("tcode", "N/A"),
                description=parsed.get("description", ""),
                module=parsed.get("module", "FI"),
                navigation=parsed.get("navigation", ""),
                required_fields=parsed.get("required_fields", []),
                steps=parsed.get("steps", []),
                common_errors=parsed.get("common_errors", []),
                best_practices=parsed.get("best_practices", []),
            )
            explanation = parsed.get("explanation", response_text)
        except (json.JSONDecodeError, KeyError):
            # Fallback: wrap the raw response
            logger.warning("sap_json_parse_failed", response=response_text[:200])
            best_match = matches[0] if matches else {}
            tcode = SAPTCode(
                tcode=best_match.get("tcode", "N/A"),
                description=best_match.get("description", "See explanation"),
                module=best_match.get("module", "FI"),
                navigation=best_match.get("navigation", ""),
                required_fields=best_match.get("required_fields", []),
                steps=best_match.get("steps", []),
                common_errors=best_match.get("common_errors", []),
                best_practices=best_match.get("best_practices", []),
            )
            explanation = response_text

        return SAPQueryResponse(tcode=tcode, explanation=explanation)
