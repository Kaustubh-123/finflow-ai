# Contributing to FinFlow AI

First off, thank you for considering contributing to FinFlow AI! 🎉

## 📋 Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Development Setup](#development-setup)
- [Making Changes](#making-changes)
- [Pull Request Process](#pull-request-process)
- [Coding Standards](#coding-standards)
- [Reporting Bugs](#reporting-bugs)
- [Suggesting Features](#suggesting-features)

## Code of Conduct

This project adheres to a [Code of Conduct](CODE_OF_CONDUCT.md). By participating, you are expected to uphold this code.

## Getting Started

1. **Fork** the repository on GitHub
2. **Clone** your fork locally
3. **Create a branch** for your changes
4. **Make your changes** and commit them
5. **Push** to your fork and submit a Pull Request

## Development Setup

### Prerequisites

- Node.js 20+
- Python 3.12+
- Docker & Docker Compose
- PostgreSQL 16+ (or use Docker)

### Quick Start

```bash
# Clone your fork
git clone https://github.com/YOUR_USERNAME/finflow-ai.git
cd finflow-ai

# Start infrastructure
docker compose -f docker/docker-compose.dev.yml up -d db chromadb

# Frontend setup
cd frontend
npm install
npm run dev

# Backend setup (in another terminal)
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

## Making Changes

### Branch Naming

- `feat/description` — New features
- `fix/description` — Bug fixes
- `docs/description` — Documentation
- `refactor/description` — Code refactoring
- `test/description` — Adding tests

### Commit Messages

We follow [Conventional Commits](https://www.conventionalcommits.org/):

```
feat(scope): add new feature
fix(scope): fix bug description
docs(scope): update documentation
refactor(scope): refactor code
test(scope): add tests
chore(scope): maintenance task
```

## Pull Request Process

1. Update documentation if needed
2. Add tests for new features
3. Ensure all tests pass
4. Update the CHANGELOG.md
5. Request review from maintainers

## Coding Standards

### Frontend (TypeScript)
- Use TypeScript strict mode
- Follow ESLint configuration
- Use functional components with hooks
- Write meaningful component names

### Backend (Python)
- Follow PEP 8 guidelines
- Use type hints everywhere
- Use Ruff for linting and formatting
- Write docstrings for public functions

## Reporting Bugs

Use the [Bug Report](https://github.com/finflow-ai/finflow-ai/issues/new?template=bug_report.md) template.

## Suggesting Features

Use the [Feature Request](https://github.com/finflow-ai/finflow-ai/issues/new?template=feature_request.md) template.

---

Thank you for contributing! 💜
