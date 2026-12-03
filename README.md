# AtlasTrail — Travel Management Website (Python + React JS)

A local, Docker-free travel management web application built with **Python (FastAPI + SQLite)** and **React JS (Vite)**.

## Privacy & Security Design
- **No Docker required**: Runs directly with local Python and Node.js.
- **No credentials or secrets**: Zero API keys, passwords, private keys, session tokens, or secret config files are included or required.
- **Synthetic demo data only**: All seeded travelers, trips, policies, destination guides, bookings, and expenses use placeholder names (`Alex Demo`, `Sam Test`, `Jordan Sample`), `@example.com` emails, and sample city labels.

## Key Capabilities
- **Operations Dashboard**: Portfolio KPIs, spend-by-category chart, active trips, and upcoming itinerary highlights.
- **Trip Workspace**: Day-by-day itinerary (with inline editing & filtering), bookings, budget & expenses ledger, interactive checklist with quick-add presets, and coordination notes.
- **Trip Cloning & Exports**: Clone a trip's schedule/checklist to new dates, export full trip packets as Markdown (`.md`), or export expense ledgers as CSV (`.csv`).
- **Analytics & Demo Currency Estimator**: Destination budget vs spend breakdown, monthly spend timeline, booking confirmation rate, policy compliance audit, and static demo currency estimator.
- **Destination Guides & Travel Policies**: Curated destination templates (one-click "Plan Trip") and synthetic lodging/dining/budget policy caps.

## Project Structure
- `backend/` — FastAPI REST API, SQLite schema (`travel_management.db`), analytics/export/currency services, synthetic demo seeder, and `pytest` test suite.
- `frontend/` — React JS (`.jsx`/`.js`) single-page app built with Vite.
- `start.sh` — Convenience script to launch both backend (`127.0.0.1:8000`) and frontend (`localhost:5173`).

## Quick Start (No Docker)

### Option 1: One-command startup
```bash
chmod +x start.sh
./start.sh
```

### Option 2: Run manually in two terminals

**Terminal 1 — Python Backend:**
```bash
cd backend
.venv/bin/uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

**Terminal 2 — React JS Frontend:**
```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. Vite proxies `/api` requests automatically to `http://127.0.0.1:8000`.

## Running Tests & Build
```bash
cd backend && .venv/bin/pytest -v
cd frontend && npm run build
```
