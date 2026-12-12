---
name: data-explorer
description: Architecture, security rules, AI analytics workflow, and development conventions for the AI Natural-Language Data Explorer MERN application.
---

# AI Natural-Language Data Explorer Skill

Use this skill when working on the **AI Natural-Language Data Explorer** MERN application in this repository.

## Project Structure

- `backend/src/config/` — Environment validation & MongoDB connection.
- `backend/src/models/` — Mongoose schemas (`User`, `Dataset`, `DatasetRow`, `AnalysisHistory`).
- `backend/src/services/` — `dataParserService.js` (CSV/XLSX parsing & profiling), `geminiService.js` (Gemini structured plan + explanation), `analyticsEngine.js` (safe in-backend aggregations & anomaly/missing-value detection).
- `backend/src/validators/` — Zod schemas for auth, analytics requests, and AI JSON plans.
- `backend/src/controllers/` & `backend/src/routes/` — REST API endpoints.
- `frontend/src/` — React + Vite + Tailwind CSS + Recharts dashboard.

## Safe AI Analytics Pipeline

1. Validate user ownership of `datasetId` and sanitize the natural-language question.
2. Send only column names, detected types (`numeric`, `categorical`, `date`, `boolean`), and the user's question to Gemini.
3. Validate Gemini's JSON response against `aiPlanSchema` (Zod).
4. Verify every referenced column exists in the dataset schema.
5. Execute only allowlisted aggregations (`SUM`, `COUNT`, `AVERAGE`, `MIN`, `MAX`) and safe inspections (`MISSING_VALUES`, `ANOMALIES`, `DUPLICATES`, `RAW`) in `analyticsEngine.js`.
6. Send computed results back to Gemini for a plain-English explanation.
7. Persist the query, plan, chart config, results, and explanation in `AnalysisHistory`.

## Verification Checklist

- Run backend unit/integration tests: `cd backend; npm test`
- Run security audit: `cd backend; npm audit` and `cd frontend; npm audit`
- Build frontend: `cd frontend; npm run build`
