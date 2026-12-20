# Wayfarer AI — Multi-Agent Trip Planner

A full-stack, multi-agent travel planning platform built by **Avi** that turns a single structured trip brief into a complete day-by-day itinerary, flight shortlist, hotel recommendations, dining guide, and budget optimization.

## Architecture

- **Frontend (`client/`)**: Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4 + `@tailwindcss/typography`, and Prisma (PostgreSQL).
- **Backend (`backend/`)**: FastAPI, Agno multi-agent orchestration, Sarvam AI (`sarvam-105b` via `agno.models.sarvam`), Exa, Firecrawl, and Google Flights / Kayak tools.

### How the Multi-Agent Background Pipeline Works

All agents share **Sarvam AI (`sarvam-105b`)** as their underlying LLM while operating as specialized agents with separate system instructions, tools, and structured schemas:

1. **Destination Explorer** — Researches landmarks, neighborhoods, and local highlights.
2. **Flight Search Assistant** — Shortlists routes, schedules, and estimated fares.
3. **Hotel Search Assistant** — Finds accommodations tailored to group size, rooms, and budget.
4. **Culinary Guide** — Curates restaurants, local markets, and dietary-friendly dining options.
5. **Itinerary Specialist** — Sequences morning, afternoon, and evening activities by traveler pace.
6. **Budget Optimizer** — Audits total costs and suggests practical savings.
7. **Structured Output Extractor** — Converts the combined agent outputs into validated JSON for the UI.

When a user submits a plan, `POST /api/plan/trigger` spawns an async background task (`asyncio.create_task`) that runs each agent step-by-step and writes live stage updates to `trip_plan_status`, while the frontend polls `/api/plans/[id]` every 5 seconds.

## Key Features

- **Frictionless Trip Planning**: Jump straight into planning (`/plan`), browsing saved itineraries (`/plans`), and reviewing generated day-by-day plans (`/plan/[id]`) with zero login barrier.
- **8-Stage Live Progress Tracker**: Polls backend generation progress every 5 seconds and visualizes all 8 stages from initialization to finishing touches.
- **Structured Results & Print Export**: Displays Day 1 immediately at the top with formatted Markdown guides (`@tailwindcss/typography`) and a print-ready itinerary layout (`Print / Save PDF`).

## Local Setup

### 1. Backend

```bash
cd backend
cp .env.example .env
# Add SARVAM_API_KEY and database/tool keys to backend/.env
uv sync
uv run uvicorn main:app --reload --port 8000
```

### 2. Frontend

```bash
cd client
cp .env.example .env.local
# Set DATABASE_URL, NEXT_PUBLIC_BASE_URL, and BACKEND_API_URL=http://localhost:8000
pnpm install
pnpm prisma generate
pnpm prisma db push
pnpm dev
```

## Author

Built by **Avi** ([github.com/Avi974](https://github.com/Avi974)).
