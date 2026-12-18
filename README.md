# HengSeng Sentiment Price Prediction Agent

Full-stack financial analytics platform for monitoring Hong Kong Stock Exchange (HKEX) equities (`0700.HK`, `9988.HK`, `3690.HK`, `9618.HK`, `1810.HK`), ingesting social and financial news sentiment, and forecasting `n+1` closing prices.

## Project Architecture

1. **Frontend (`frontend/`)**: React 19 + Vite + Recharts financial analytics dashboard.
2. **Backend (`backend/`)**: Node.js + Express 5 (ES Modules) REST API gateway & PostgreSQL persistence layer.
3. **AI Service (`ai-service/`)**: Python 3.12 + FastAPI + `yfinance` + `ProsusAI/finbert` + `XGBoost` + `scikit-learn`.

```text
React Frontend (:5173)
        │
        ▼
Express Backend (:5000) ──► PostgreSQL / Supabase (:5432/6543)
        │
        ▼
FastAPI AI Service (:8000)
 ├── yfinance (HKEX OHLCV bars)
 ├── NewsAPI.org (with optional Exa.com support, 10-day UTC financial news)
 ├── Apify (2 social sources: Twitter/X + Reddit, 10-day UTC)
 ├── ProsusAI/finbert (sentiment scoring)
 └── XGBoost (saved model artifacts + n+1 prediction + out-of-sample evaluation)
```

## Quick Start (Fresh Installation)

### 1. Database Setup (PostgreSQL / Supabase)

Apply [backend/database/schema.sql](backend/database/schema.sql) and [backend/database/seed.sql](backend/database/seed.sql) to your PostgreSQL database:

```bash
psql -U postgres -c "CREATE DATABASE hengseng_db;"
psql -U postgres -d hengseng_db -f backend/database/schema.sql
psql -U postgres -d hengseng_db -f backend/database/seed.sql
```

### 2. Python AI Service Setup (`ai-service/`)

```bash
cd ai-service
python -m venv venv
# Windows:
.\venv\Scripts\activate
# macOS/Linux:
# source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

Configure `ai-service/.env` with:
- `APIFY_API_TOKEN`
- `APIFY_ACTOR_ID_TWITTER` (e.g. `apidojo~tweet-scraper`)
- `APIFY_ACTOR_ID_REDDIT` (e.g. `trudax~reddit-scraper-lite`)
- `NEWS_API_KEY` (NewsAPI.org key; also supports `EXA_API_KEY` for Exa.com)

Start the AI service:

```bash
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

### 3. Backend Setup (`backend/`)

```bash
cd backend
npm install
cp .env.example .env
# Set DATABASE_URL in backend/.env
npm run dev
```

### 4. Frontend Setup (`frontend/`)

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

## Model & Evaluation Methodology

- **Features**: `close`, `daily_return`, `price_change`, `volume_log`, `ma_7`, `ma_14`, `ma_30`, `volatility_7`, `rsi_14`, `high_low_spread`.
- **Target**: `target_next_close = close.shift(-1)` (`n+1` next trading day close).
- **Artifacts**: Trained XGBoost models and metadata are persisted per ticker under `ai-service/data/models/` (`*_xgb.json`, `*_meta.json`).
- **Validation**: Chronological 80/20 out-of-sample split reporting `MAE`, `RMSE`, `MAPE`, `R²`, `Directional Accuracy`, and naive persistence baseline (`baseline_mae`, `baseline_rmse`).

## Testing & Verification

```bash
# Backend Jest + Supertest suite
cd backend
npm test

# Frontend production build
cd frontend
npm run build
```
