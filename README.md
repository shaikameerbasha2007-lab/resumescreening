# HireLens AI — Intelligent Resume Screening Agent

Explainable, evidence-based, and name-invariance tested resume screening powered by Gemini (`@google/genai`) and Express.

## Features

- **Three Mandatory Agent Tools** (implemented in `server/tools.ts` behind a clean `ScreeningToolProvider` interface):
  - `get_job_requirements()` — retrieves the Entry-Level Machine Learning Engineer JD and 100-point rubric.
  - `read_resume(id)` — retrieves the candidate resume by anonymous ID (`CAND-001`–`CAND-005`) and redacts name/location markers before scoring.
  - `save_score(id, score, evidence)` — verifies every quotation verbatim against the source resume text, enforces rubric bounds and score consistency, and persists atomically to `data/evaluations.json`.
- **Demonstration Mock Tool Notice**: External ATS/HRIS tools are not connected in this sandbox, so `server/tools.ts` provides clearly labeled mock implementations that can be replaced with live integrations without modifying the agent workflow (`server/agent.ts`).
- **Real Gemini Function Calling**: Uses `ai.interactions.create` with model `gemini-helium`, deterministic `seed: 42`, and server-side `GEMINI_API_KEY`.
- **Bias & Fairness Name-Invariance Testing**: Swap any candidate's display name, re-run evaluation on the unchanged resume, and verify `PASS` (±1 pt tolerance) or `FAIL`.
- **Interactive Dashboard & PDF Export**: Dashboard charts, Candidate Comparison with filters/sorting/search, 10-section Candidate Detailed Analysis with clickable verbatim evidence highlighting, live 8-stage AI Screening Agent monitor with Pause/Retry, and structured PDF/JSON report exports.

## Local Setup

1. Copy `.env.example` to `.env` and configure `GEMINI_API_KEY` (automatically injected in AI Studio).
2. Install dependencies: `npm install`
3. Start the full-stack dev server: `npm run dev` (serves Express API + Vite frontend on port `3000`).
4. Build for production: `npm run build`
5. Run production server: `npm start`

All resumes and job descriptions included in `server/data.ts` are **fictional demonstration data**.
