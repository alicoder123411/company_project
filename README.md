# HengSeng Sentiment Price Prediction Agent

Full-stack financial analytics platform for monitoring Hong Kong Stock Exchange (HKEX) equities, aggregating social and financial news sentiment, and surfacing AI-driven next-period price predictions.

## Project Architecture

The system is structured as three independent services:

1. **Backend (`backend/`)**: Node.js + Express.js (ES Modules) REST API gateway, PostgreSQL persistence layer, and FastAPI integration client.
2. **Frontend (`frontend/`)**: React.js + Vite + Recharts interactive financial analytics dashboard.
3. **AI Service (`ai-service/`)**: Python + FastAPI service (developed separately; runs on `http://127.0.0.1:8000`).

```text
React Frontend (Vite :5173)
        │
        ▼
Node.js + Express Backend (:5000) ──► PostgreSQL (:5432)
        │
        ▼
Python FastAPI AI Service (:8000)
```

## Technology Stack

- **Backend**: Node.js, Express 5, PostgreSQL (`pg`), Axios, `dotenv`, `cors`, `helmet`, `morgan`, `express-rate-limit`, Jest, Supertest
- **Frontend**: React 19, Vite, React Router DOM, Axios, Recharts, Lucide React, CSS
- **AI Service**: Python, FastAPI (external service in `ai-service/`)

## Folder Structure

```text
compnay-project/
├── ai-service/               # Existing Python FastAPI service (managed separately)
├── backend/
│   ├── database/
│   │   ├── schema.sql        # PostgreSQL tables & indexes (UTC timestamps)
│   │   └── seed.sql          # Initial HKEX reference assets
│   ├── src/
│   │   ├── config/           # Environment & PostgreSQL pool configuration
│   │   ├── controllers/      # Route handlers
│   │   ├── middleware/       # Logger, 404, global error handler
│   │   ├── models/           # Parameterized PostgreSQL queries
│   │   ├── routes/           # Express API routers
│   │   ├── services/         # Business logic & FastAPI integration
│   │   ├── utils/            # Async wrapper, API response helpers, logger
│   │   └── app.js            # Express application setup
│   ├── tests/                # Jest + Supertest API tests
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/       # Reusable UI, charts, tables, cards
│   │   ├── context/          # Global system health & navigation state
│   │   ├── hooks/            # Data-fetching hooks
│   │   ├── pages/            # Dashboard, Assets, Details, Sentiment, Predictions, News, Evaluation
│   │   ├── services/         # Axios API clients
│   │   ├── styles/           # Global & dashboard CSS
│   │   ├── utils/            # Formatting & constants
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   └── package.json
└── README.md
```

## Setup Instructions

### 1. PostgreSQL Setup

Create a database named `hengseng_db` and apply the schema and reference seed:

```bash
psql -U postgres -c "CREATE DATABASE hengseng_db;"
psql -U postgres -d hengseng_db -f backend/database/schema.sql
psql -U postgres -d hengseng_db -f backend/database/seed.sql
```

The seed file inserts five initial HKEX reference assets (`0700.HK`, `9988.HK`, `3690.HK`, `9618.HK`, `1810.HK`) without fabricated prices, sentiment, or metrics.

### 2. Backend Setup

```bash
cd backend
cp .env.example .env
# Update DATABASE_URL in .env with your PostgreSQL credentials
npm install
npm run dev
```

Backend environment variables (`backend/.env.example`):

```env
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/hengseng_db
AI_SERVICE_URL=http://127.0.0.1:8000
```

### 3. Frontend Setup

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Frontend environment variables (`frontend/.env.example`):

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

### 4. AI Service Integration

The backend communicates with the Python FastAPI AI service at `AI_SERVICE_URL` (`http://127.0.0.1:8000`) via `backend/src/services/aiService.js`.

- Endpoint paths are centralized in `AI_ENDPOINTS` inside `aiService.js` and can be overridden via environment variables.
- If the AI service is offline or an endpoint is not yet implemented, the backend returns a clear `unavailable` or `pending` status without fabricating predictions.

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Backend, PostgreSQL, and AI service health status |
| `GET` | `/api/assets` | List tracked HKEX assets (supports `?search=` and `?exchange=`) |
| `GET` | `/api/assets/:ticker` | Detailed asset view with sentiment, predictions, engagement, and news |
| `GET` | `/api/sentiment` | Latest aggregated sentiment summary and per-asset records |
| `GET` | `/api/sentiment/:ticker` | Latest sentiment and engagement for a ticker |
| `GET` | `/api/sentiment/:ticker/history` | Historical sentiment time series for a ticker |
| `GET` | `/api/predictions` | List stored price predictions |
| `GET` | `/api/predictions/:ticker` | Predictions for a specific ticker |
| `POST` | `/api/predictions/run` | Trigger next-period price prediction via AI service |
| `GET` | `/api/news` | List financial news articles |
| `GET` | `/api/news/:ticker` | Financial news articles for a ticker |
| `POST` | `/api/ingestion/run` | Trigger social/news ingestion via AI service |
| `GET` | `/api/ingestion/status` | Check AI service ingestion & integration matrix |
| `GET` | `/api/evaluation` | List model evaluation metrics (MAE, RMSE, directional accuracy) |
| `GET` | `/api/evaluation/:ticker` | Evaluation metrics for a specific ticker |
| `GET` | `/api/dashboard/summary` | Dashboard KPIs and latest news |
| `GET` | `/api/dashboard/rankings` | Top positive, top negative, and full asset rankings |
| `GET` | `/api/dashboard/charts` | Sentiment distribution, price trend, and direction breakdown |

## Testing & Build

### Backend Tests

```bash
cd backend
npm test
```

### Frontend Production Build

```bash
cd frontend
npm run build
```
