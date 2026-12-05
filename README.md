# ContentMachine 365

**Create. Automate. Publish. Grow.**

An AI-powered social media content creation, management, scheduling, automation, and publishing platform.

## Project Structure

```
contentmachine-365/
├── backend/                 # FastAPI backend
│   ├── app/
│   │   ├── api/            # API routes
│   │   ├── core/           # Core configuration & security
│   │   ├── crud.py         # Database operations
│   │   ├── db/             # Database session & base
│   │   ├── models/         # SQLAlchemy models
│   │   ├── schemas.py      # Pydantic schemas
│   │   └── main.py         # FastAPI app entry point
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env.example
├── frontend/               # Next.js frontend
│   ├── src/
│   │   ├── app/            # Next.js App Router pages
│   │   ├── components/     # React components
│   │   ├── context/        # React context providers
│   │   ├── lib/            # Utility functions
│   │   └── types/          # TypeScript types
│   ├── package.json
│   ├── Dockerfile
│   └── .env.example
├── docker-compose.yml      # Local development orchestration
└── README.md
```

## Features (Stage 1 - Foundation)

- **Authentication System**: JWT-based auth with signup, login, logout
- **User Management**: User profiles, roles, and permissions
- **Organization Management**: Multi-tenant organizations with subscription plans
- **Brand Voice Memory**: Create and manage multiple brand identities
- **Modern UI**: Next.js 14, Tailwind CSS, dark mode support
- **Docker Support**: Full containerization for development

## Getting Started

### Prerequisites

- Docker & Docker Compose
- Node.js 20+ (for local frontend development)
- Python 3.11+ (for local backend development)

### Quick Start with Docker

1. Clone the repository
2. Copy environment files:
   ```bash
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   ```
3. Start all services:
   ```bash
   docker-compose up -d
   ```
4. Access the application:
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:8000
   - API Docs: http://localhost:8000/api/v1/openapi.json

### Local Development

#### Backend
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
# Edit .env with your settings
uvicorn app.main:app --reload
```

#### Frontend
```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

## Development Stages

- **Stage 1**: ✅ Project Foundation, Auth, Organizations, Brands (Current)
- **Stage 2**: AI Content Studio, Creative Studio, Brand Voice Memory
- **Stage 3**: Social Media OAuth Integrations (Facebook, Instagram, LinkedIn, X, Pinterest, YouTube)
- **Stage 4**: Content Calendar, Cloud Scheduling, Automatic Publishing
- **Stage 5**: Automation Builder, Analytics
- **Stage 6**: Subscriptions, Payment Integration, Admin Dashboard
- **Stage 7**: Security Testing, Performance Optimization, Deployment

## Tech Stack

- **Backend**: FastAPI, SQLAlchemy, PostgreSQL, Redis, Celery
- **Frontend**: Next.js 14, React 18, TypeScript, Tailwind CSS
- **Desktop**: Tauri 2 (planned)
- **Mobile**: React Native / Expo (planned)
- **Infrastructure**: Docker, PostgreSQL, Redis, S3-compatible storage

## Environment Variables

See `.env.example` files in `backend/` and `frontend/` for all required variables.

## License

Proprietary - All rights reserved.