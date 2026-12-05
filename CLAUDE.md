# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Architecture Overview

ContentMachine 365 is a monorepo structured for a scalable SaaS platform:

- `backend/`: FastAPI application (Python) handling business logic, API endpoints, database interactions, and background tasks.
- `frontend/`: Next.js web application (React/TypeScript) providing the dashboard and UI.
- `desktop/`: Tauri application (Rust/React) providing the native desktop experience, sharing core logic with `frontend/`.
- `shared/`: Shared TypeScript types and utilities used by frontend and desktop apps.

## Common Development Tasks

Since this project is in early development, use these commands in their respective directories:

### Backend (FastAPI)
- **Run server**: `uvicorn main:app --reload` (from `backend/` directory)
- **Run tests**: `pytest`

### Frontend/Desktop (Next.js/Tauri)
- **Run dev server**: `npm run dev` (from `frontend/` or `desktop/` directory)
- **Build**: `npm run build`
