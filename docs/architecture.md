# FinFlow AI — Architecture Guide

## System Overview

FinFlow AI follows a **client-server architecture** with a clear separation between the frontend presentation layer and the backend API/AI processing layer.

```
┌─────────────────────────────────────────────────────────────┐
│                        Client Layer                          │
│  ┌───────────────────────────────────────────────────────┐  │
│  │              Next.js 15 (App Router)                   │  │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌─────────┐ │  │
│  │  │ Pages    │ │Components│ │ Stores   │ │  Hooks  │ │  │
│  │  │ (RSC +   │ │(shadcn/ui│ │(Zustand) │ │(Custom) │ │  │
│  │  │  Client) │ │ + Custom)│ │          │ │         │ │  │
│  │  └──────────┘ └──────────┘ └──────────┘ └─────────┘ │  │
│  └───────────────────────┬───────────────────────────────┘  │
│                          │ REST API (fetch)                   │
├──────────────────────────┼──────────────────────────────────┤
│                    API Gateway Layer                          │
│  ┌───────────────────────┼───────────────────────────────┐  │
│  │              FastAPI (Python 3.12)                     │  │
│  │  ┌─────────┐ ┌───────┴──────┐ ┌──────────────────┐  │  │
│  │  │  Auth   │ │ Rate Limiter │ │  CORS Middleware  │  │  │
│  │  └────┬────┘ └──────────────┘ └──────────────────┘  │  │
│  │       │                                               │  │
│  │  ┌────┴──────────────────────────────────────────┐   │  │
│  │  │              API Routers (v1)                   │   │  │
│  │  │  chat │ sap │ invoice │ journal │ ratios │ ... │   │  │
│  │  └───────────────────┬────────────────────────────┘   │  │
│  │                      │                                 │  │
│  │  ┌───────────────────┴────────────────────────────┐   │  │
│  │  │              Service Layer                      │   │  │
│  │  │  AIChatService │ SAPService │ InvoiceService   │   │  │
│  │  │  JournalService│ RatioService│ DocumentRAG     │   │  │
│  │  └──────────┬─────────────────────┬───────────────┘   │  │
│  └─────────────┼─────────────────────┼───────────────────┘  │
│                │                     │                        │
├────────────────┼─────────────────────┼───────────────────────┤
│           AI Layer                Data Layer                  │
│  ┌─────────────┴──────┐  ┌───────┴────────────────────┐    │
│  │    LangChain        │  │     PostgreSQL 16           │    │
│  │  ┌──────────────┐  │  │  (Users, Chats, Invoices,  │    │
│  │  │ ChatAnthropic│  │  │   Journal Entries, History) │    │
│  │  │ (Claude API) │  │  └────────────────────────────┘    │
│  │  └──────────────┘  │                                     │
│  │  ┌──────────────┐  │  ┌────────────────────────────┐    │
│  │  │  Embeddings  │  │  │      ChromaDB               │    │
│  │  │  (for RAG)   │──┼──│  (Vector Store for RAG)     │    │
│  │  └──────────────┘  │  └────────────────────────────┘    │
│  └─────────────────────┘                                     │
└─────────────────────────────────────────────────────────────┘
```

## Design Patterns

### Service Layer Pattern
All business logic lives in service classes (`app/services/`). API routers are thin — they validate input, call the appropriate service, and return the response.

### Repository Pattern
Database access is abstracted through SQLAlchemy models and async sessions. Services use the database session dependency for data access.

### Dependency Injection
FastAPI's dependency injection system is used extensively for:
- Database sessions (`get_db`)
- Authentication (`verify_api_key`)
- Rate limiting (`rate_limiter`)
- Configuration (`get_settings`)

## Data Flow Examples

### Chat Flow
1. User sends message via frontend
2. Frontend calls `POST /api/v1/chat`
3. Router validates input, passes to `AIChatService`
4. Service builds conversation history from DB
5. LangChain sends message to Claude with finance system prompt
6. Response saved to PostgreSQL
7. Activity logged
8. Response returned to frontend

### RAG Document Query Flow
1. User uploads PDF via frontend
2. Backend splits PDF into chunks
3. Chunks embedded and stored in ChromaDB
4. User asks a question
5. Question embedded, similar chunks retrieved from ChromaDB
6. Chunks + question sent to Claude for answer generation
7. Answer returned with cited source chunks

## Security

- **API Key Auth**: Bearer token authentication on all API endpoints
- **Rate Limiting**: Token bucket algorithm (configurable)
- **CORS**: Configurable allowed origins
- **Input Validation**: Pydantic schemas validate all input
- **SQL Injection**: Protected by SQLAlchemy ORM
- **File Upload**: Size limits and type validation

## Technology Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Frontend Framework | Next.js 15 | RSC support, App Router, great DX |
| UI Library | shadcn/ui | Customizable, accessible, production-ready |
| State Management | Zustand | Lightweight, TypeScript-friendly |
| Backend Framework | FastAPI | Async, auto-docs, Python ecosystem |
| Database | PostgreSQL | Reliable, feature-rich RDBMS |
| Vector DB | ChromaDB | Easy setup, good for RAG |
| AI Orchestration | LangChain | Flexible, model-agnostic |
| AI Model | Claude | Strong reasoning, vision capabilities |
