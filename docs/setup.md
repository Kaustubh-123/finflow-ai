# FinFlow AI — Setup Guide

## Prerequisites

| Tool | Version | Required |
|------|---------|----------|
| Node.js | 20+ | ✅ |
| Python | 3.12+ | ✅ |
| Docker | 24+ | Recommended |
| PostgreSQL | 16+ | ✅ (or via Docker) |
| Git | 2.40+ | ✅ |

## Quick Start with Docker

The fastest way to get started:

```bash
# 1. Clone the repository
git clone https://github.com/yourusername/finflow-ai.git
cd finflow-ai

# 2. Set up environment variables
cp .env.example .env
# Edit .env and set ANTHROPIC_API_KEY

# 3. Start all services
docker compose -f docker/docker-compose.yml up --build

# 4. Open the app
# Frontend: http://localhost:3000
# Backend: http://localhost:8000
# API Docs: http://localhost:8000/docs
```

## Manual Development Setup

### Backend

```bash
cd backend

# Create and activate virtual environment
python -m venv venv
source venv/bin/activate        # macOS/Linux
# venv\Scripts\activate         # Windows

# Install dependencies
pip install -r requirements.txt

# Start PostgreSQL and ChromaDB
docker compose -f ../docker/docker-compose.yml up -d db chromadb

# Set environment variables
export DATABASE_URL=postgresql+asyncpg://postgres:postgres@localhost:5432/finflow
export ANTHROPIC_API_KEY=your_key_here
export API_KEY=your_api_key

# Run database migrations
alembic upgrade head

# Start the backend
uvicorn app.main:app --reload --port 8000
```

### Frontend

```bash
cd frontend

# Install dependencies
npm install

# Set environment
echo "NEXT_PUBLIC_API_URL=http://localhost:8000" > .env.local

# Start the frontend
npm run dev
```

## Environment Variables Reference

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `ANTHROPIC_API_KEY` | Claude API key | — | ✅ |
| `AI_MODEL` | AI model to use | `claude-sonnet-4-20250514` | ❌ |
| `DATABASE_URL` | PostgreSQL connection string | `postgresql+asyncpg://...` | ✅ |
| `CHROMA_URL` | ChromaDB server URL | `http://localhost:8001` | ✅ |
| `API_KEY` | Backend API authentication key | — | ✅ |
| `CORS_ORIGINS` | Allowed CORS origins | `http://localhost:3000` | ❌ |
| `LOG_LEVEL` | Logging level | `INFO` | ❌ |
| `RATE_LIMIT_REQUESTS` | Max requests per window | `100` | ❌ |
| `RATE_LIMIT_WINDOW` | Rate limit window (seconds) | `60` | ❌ |

## Troubleshooting

### PostgreSQL Connection Issues

```bash
# Check if PostgreSQL is running
docker ps | grep postgres

# Check logs
docker logs finflow-ai-db-1
```

### ChromaDB Issues

```bash
# Verify ChromaDB is accessible
curl http://localhost:8001/api/v1/heartbeat
```

### Frontend Build Errors

```bash
# Clear cache and rebuild
rm -rf .next node_modules
npm install
npm run build
```

### API Key Issues

Make sure your `.env` file contains a valid `ANTHROPIC_API_KEY`. You can get one from [console.anthropic.com](https://console.anthropic.com/).
