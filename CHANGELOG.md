# Changelog

All notable changes to FinFlow AI will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2025-06-26

### Added

- **AI Finance Chat** — Conversational AI for accounting concepts, SAP FICO, GST, TDS, IFRS, Ind AS
- **SAP Assistant** — T-Code lookup with navigation, required fields, and step-by-step instructions
- **Invoice Analyzer** — AI-powered extraction from PDF, PNG, and JPEG invoices
- **Journal Entry Generator** — Automatic accounting entry generation with export
- **Financial Ratio Analyzer** — Calculate and interpret key financial ratios
- **Document Chat (RAG)** — Upload PDFs and ask questions with cited answers
- **Dashboard** — Overview with stats cards, recent activity, and uploads
- **History** — Searchable history of all AI interactions
- **Dark Mode** — System-aware dark/light theme toggle
- **Docker Support** — Full Docker Compose setup for all services
- **REST API** — OpenAPI-documented FastAPI backend
- **Authentication** — API key-based authentication
- **Rate Limiting** — Configurable request rate limiting

### Infrastructure

- Next.js 15 frontend with TypeScript and TailwindCSS
- FastAPI backend with async PostgreSQL
- ChromaDB for vector search and RAG
- LangChain for AI orchestration
- GitHub Actions CI/CD pipeline
- Comprehensive documentation

## [Unreleased]

### Planned

- OAuth2 / JWT authentication
- Multi-user support
- Export to Excel/PDF
- Audit trail logging
- Real-time notifications
- SAP S/4HANA integration
