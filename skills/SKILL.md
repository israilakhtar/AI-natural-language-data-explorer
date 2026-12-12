---
name: data-explorer
description: Architecture, security rules, AI analytics workflow, and development conventions for the AI Natural-Language Data Explorer MERN application.
---

# AI Natural-Language Data Explorer Skill

This skill documents the architecture, security invariants, and development workflow for the **AI Natural-Language Data Explorer** MERN stack platform.

## Architecture Overview

- **Frontend**: React.js + Vite + Tailwind CSS + Recharts (`frontend/`).
- **Backend**: Node.js + Express.js following strict MVC (`backend/`).
- **Database**: MongoDB with Mongoose (`Users`, `Datasets`, `DatasetRows`, `AnalysisHistory`).
- **AI**: Google Gemini API called exclusively from `backend/src/services/geminiService.js`.

## Critical Security & AI Invariants

1. **No Arbitrary Execution**: Gemini NEVER generates or executes JavaScript, SQL, or MongoDB queries. It only outputs a structured JSON analysis plan validated by Zod (`backend/src/validators/aiPlanSchema.js`).
2. **Column & Operation Allowlist**: Every column referenced in an AI plan must exist in the dataset's detected schema. Only `SUM`, `COUNT`, `AVERAGE`, `MIN`, `MAX` (plus safe inspection modes `MISSING_VALUES`, `ANOMALIES`, `DUPLICATES`, `RAW`) are permitted.
3. **No Fake AI**: If `GEMINI_API_KEY` is missing or Gemini fails, return a clear `503` error. Never return hardcoded responses disguised as AI output.
4. **Strict Upload Validation**: Validate extension (`.csv`, `.xlsx`, `.xls`), MIME type, file signature (magic bytes), file size, row count, and column count.
5. **Ownership & Auth**: Passwords hashed with `bcrypt`. JWT stored in `httpOnly` cookies. Every dataset and history route enforces `userId` ownership.

## Local Development Commands

```powershell
# Backend
cd backend; npm install; npm run dev

# Frontend
cd frontend; npm install; npm run dev

# Backend Tests
cd backend; npm test
```
