<div align="center">

# 🏦 FinFlow AI

### AI-Powered Finance Workflow Assistant

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=next.js)](https://nextjs.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?logo=fastapi)](https://fastapi.tiangolo.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-3178C6?logo=typescript)](https://www.typescriptlang.org/)
[![Python](https://img.shields.io/badge/Python-3.12-3776AB?logo=python)](https://www.python.org/)
[![Claude AI](https://img.shields.io/badge/Claude-AI-D4A574?logo=anthropic)](https://www.anthropic.com/)
[![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?logo=docker)](https://www.docker.com/)

**FinFlow AI** is a production-ready, open-source AI assistant for **SAP FICO consultants**, **accountants**, **finance students**, **auditors**, and **treasury professionals**. It automates common finance workflows using modern AI.

[Getting Started](#-getting-started) · [Features](#-features) · [Documentation](#-documentation) · [Contributing](#-contributing)

</div>

---

## ✨ Features

<table>
<tr>
<td width="50%">

### 🤖 AI Finance Chat
Chat with an AI that understands accounting concepts, SAP FICO, GST, TDS, IFRS, Ind AS, and financial statements.

### 📋 SAP Assistant
Get instant T-Code lookups with navigation paths, required fields, step-by-step instructions, and best practices.

### 📄 Invoice Analyzer
Upload PDF/PNG/JPEG invoices and extract vendor details, GST numbers, tax amounts, and totals using AI vision.

### 📝 Journal Entry Generator
Automatically generate proper accounting journal entries from invoices or text descriptions, with export support.

</td>
<td width="50%">

### 📊 Financial Ratio Analyzer
Upload financial statements and get AI-calculated ratios with interpretations: Current Ratio, ROE, ROA, Debt-to-Equity, and more.

### 📚 Document Chat (RAG)
Upload financial documents and ask questions. Get AI-powered answers with cited source chunks using vector search.

### 📈 Dashboard
Overview dashboard with stats cards, recent activity feed, and upload history at a glance.

### 🕐 History
Complete searchable history of all AI chats, invoice analyses, journal entries, and document queries.

</td>
</tr>
</table>

---

## 📸 Screenshots

<table>
<tr>
<td><em>Landing Page</em></td>
<td><em>Dashboard</em></td>
</tr>
<tr>
<td><img src="screenshots/landing.png" alt="Landing Page" width="400"/></td>
<td><img src="screenshots/dashboard.png" alt="Dashboard" width="400"/></td>
</tr>
<tr>
<td><em>AI Finance Chat</em></td>
<td><em>Invoice Analyzer</em></td>
</tr>
<tr>
<td><img src="screenshots/chat.png" alt="AI Chat" width="400"/></td>
<td><img src="screenshots/invoice.png" alt="Invoice Analyzer" width="400"/></td>
</tr>
</table>

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Frontend (Next.js 15)                 │
│            TypeScript · TailwindCSS · shadcn/ui          │
├─────────────────────────────────────────────────────────┤
│                      REST API Layer                      │
├─────────────────────────────────────────────────────────┤
│                   Backend (FastAPI)                       │
│          LangChain · Claude API · Python 3.12            │
├──────────────────────┬──────────────────────────────────┤
│   PostgreSQL 16      │         ChromaDB                  │
│   (Structured Data)  │    (Vector Search / RAG)          │
└──────────────────────┴──────────────────────────────────┘
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** 20+ and npm
- **Python** 3.12+
- **Docker** & Docker Compose (recommended)
- **Anthropic API Key** ([Get one here](https://console.anthropic.com/))

### Option 1: Docker (Recommended)

```bash
# Clone the repository
git clone https://github.com/yourusername/finflow-ai.git
cd finflow-ai

# Configure environment
cp .env.example .env
# Edit .env and add your ANTHROPIC_API_KEY

# Start all services
docker compose -f docker/docker-compose.yml up --build

# Access the app
# Frontend: http://localhost:3000
# Backend API: http://localhost:8000
# API Docs: http://localhost:8000/docs
```

### Option 2: Manual Setup

#### Backend

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Set up environment
cp ../.env.example ../.env
# Edit .env with your configuration

# Start PostgreSQL and ChromaDB (via Docker)
docker compose -f ../docker/docker-compose.yml up -d db chromadb

# Run database migrations
alembic upgrade head

# Start the server
uvicorn app.main:app --reload --port 8000
```

#### Frontend

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

Visit **http://localhost:3000** to access FinFlow AI.

---

## 📁 Project Structure

```
finflow-ai/
├── frontend/               # Next.js 15 application
│   ├── src/
│   │   ├── app/            # App Router pages
│   │   ├── components/     # React components
│   │   ├── lib/            # Utilities & API client
│   │   ├── hooks/          # Custom React hooks
│   │   └── stores/         # Zustand state stores
│   └── public/             # Static assets
│
├── backend/                # FastAPI application
│   ├── app/
│   │   ├── api/v1/         # API route handlers
│   │   ├── core/           # Config, auth, middleware
│   │   ├── db/             # Database session & migrations
│   │   ├── models/         # SQLAlchemy ORM models
│   │   ├── schemas/        # Pydantic schemas
│   │   └── services/       # Business logic & AI
│   ├── data/               # Knowledge base files
│   └── tests/              # Backend tests
│
├── docker/                 # Docker Compose files
├── docs/                   # Documentation
├── .github/                # CI/CD & templates
└── screenshots/            # App screenshots
```

---

## 📚 Documentation

| Document | Description |
|----------|-------------|
| [Setup Guide](docs/setup.md) | Detailed installation and configuration |
| [API Reference](docs/api.md) | REST API endpoints and examples |
| [Architecture](docs/architecture.md) | System design and tech decisions |
| [Contributing](CONTRIBUTING.md) | How to contribute to FinFlow AI |
| [Changelog](CHANGELOG.md) | Version history and release notes |

---

## 🛣️ Roadmap

- [x] AI Finance Chat with Claude
- [x] SAP FICO T-Code Assistant
- [x] Invoice Analyzer (PDF/Image)
- [x] Journal Entry Generator
- [x] Financial Ratio Analyzer
- [x] Document Chat with RAG
- [x] Dashboard & History
- [x] Docker Support
- [ ] OAuth2 / JWT Authentication
- [ ] Multi-user & Team Support
- [ ] Export to Excel / PDF
- [ ] SAP S/4HANA Direct Integration
- [ ] Audit Trail & Compliance Logging
- [ ] Real-time Notifications
- [ ] Mobile Responsive PWA
- [ ] Plugin / Extension System

---

## 🤝 Contributing

We welcome contributions! Please see our [Contributing Guide](CONTRIBUTING.md) for details.

1. Fork the repository
2. Create your feature branch (`git checkout -b feat/amazing-feature`)
3. Commit your changes (`git commit -m 'feat: add amazing feature'`)
4. Push to the branch (`git push origin feat/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

---

## 🙏 Acknowledgments

- [Anthropic Claude](https://www.anthropic.com/) — AI backbone
- [Next.js](https://nextjs.org/) — React framework
- [FastAPI](https://fastapi.tiangolo.com/) — Python API framework
- [LangChain](https://www.langchain.com/) — AI orchestration
- [shadcn/ui](https://ui.shadcn.com/) — UI components
- [ChromaDB](https://www.trychroma.com/) — Vector database

---

<div align="center">

**Built with ❤️ for the finance community**

[⬆ Back to Top](#-finflow-ai)

</div>
