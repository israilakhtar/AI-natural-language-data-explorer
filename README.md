# AI Natural-Language Data Explorer

A full-stack MERN (MongoDB, Express.js, React.js, Node.js) AI-powered data analytics platform. Upload CSV or Excel datasets, automatically detect column types and data quality metrics, and ask questions in plain English to generate interactive Recharts visualizations and AI-written insights.

## Architecture

- **Frontend (`frontend/`)**: React 19 + Vite + Tailwind CSS v4 + Recharts + Lucide Icons.
- **Backend (`backend/`)**: Node.js + Express.js MVC architecture with Zod validation, Helmet, CORS allowlist, rate limiting, NoSQL key sanitization, and HTTP-only JWT cookie authentication.
- **Database (MongoDB + Mongoose)**:
  - `Users`: User accounts with `bcryptjs` password hashing.
  - `Datasets`: Dataset metadata, column schema, missing/duplicate counts, and suggested questions.
  - `DatasetRows`: Normalized row documents indexed by `{ datasetId, rowIndex }`.
  - `AnalysisHistory`: Saved queries, validated AI plans, chart configs, results, and explanations.
- **AI Integration (`backend/src/services/geminiService.js`)**:
  1. Sends user question + dataset column schema to Gemini.
  2. Receives a structured JSON analysis plan validated strictly with Zod (`aiPlanSchema`).
  3. Verifies all referenced columns exist and only allowlisted operations (`SUM`, `COUNT`, `AVERAGE`, `MIN`, `MAX`, `TREND`, `MISSING_VALUES`, `ANOMALIES`, `DUPLICATES`, `RAW`) are used.
  4. Executes aggregations securely in `analyticsEngine.js` (never executes AI-generated code or raw MongoDB queries).
  5. Sends computed results back to Gemini for a plain-English explanation and bulleted insights.

## Local Development Setup

### Prerequisites
- Node.js 20+
- MongoDB running locally on `127.0.0.1:27017`
- A Google Gemini API key (`GEMINI_API_KEY`)

### 1. Configure Environment Variables

Copy `backend/.env.example` to `backend/.env` and set your `JWT_SECRET` and `GEMINI_API_KEY`:

```powershell
Copy-Item backend\.env.example backend\.env
```

### 2. Install Dependencies & Run

```powershell
# Terminal 1 - Backend
cd backend
npm install
npm run dev

# Terminal 2 - Frontend
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

### 3. Run Tests & Production Build

```powershell
# Backend unit tests
cd backend; npm test

# Frontend production build
cd frontend; npm run build
```

## Cloud Deployment Guide

1. **Database (MongoDB Atlas)**:
   - Create a free or dedicated M0/M10 cluster in MongoDB Atlas.
   - Configure IP access list & database user.
   - Set `MONGODB_URI` in your backend host environment to the Atlas SRV connection string.
2. **Backend (Render / Railway / Fly.io)**:
   - Set `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `GEMINI_API_KEY`, and `CORS_ORIGIN=https://your-frontend-domain.com`.
   - Start command: `npm start` inside `backend/`.
3. **Frontend (Vercel / Netlify)**:
   - Root directory: `frontend/`
   - Build command: `npm run build`, Output directory: `dist`
   - Set `VITE_API_BASE_URL=https://your-backend-domain.com/api`.
