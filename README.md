# The AI Learning Companion — Teach, Don't Tell

An interactive, Socratic AI-powered learning platform designed to help students **reason through Binary Search** rather than immediately revealing answers.

---

## 1. Project Introduction

Most AI chat interfaces act as answer engines—handing students a finished solution on the first prompt. **The AI Learning Companion** reverses that pattern: it evaluates natural-language reasoning step by step, diagnoses specific misconceptions, asks neutral clarifying questions when needed, delivers targeted progressive hints, and assesses understanding with an evidence-based summary.

---

## 2. Problem Statement

Students learn algorithms deeply only when they actively trace search boundaries, recognize faulty assumptions (such as sequential scanning instead of halving), and verify how each comparison eliminates half of the remaining search range.

This application implements the **Binary Search Concept Card** practice problem:

- **Sorted Array**: `[3, 8, 12, 17, 23, 31, 38, 42, 56]`
- **Target Element**: `31`
- **Reference Trace**:
  - Iteration 1: `low = 0, high = 8, mid = 4, array[4] = 23` (`31 > 23` → `low = 5`)
  - Iteration 2: `low = 5, high = 8, mid = 6, array[6] = 38` (`31 < 38` → `high = 5`)
  - Iteration 3: `low = 5, high = 5, mid = 5, array[5] = 31` (Target found at index `5`, `3` middle elements inspected)

---

## 3. Features

- **Persistent Two-Column Learning Workspace**: The Binary Search Concept Card, learning objectives, rules, array, and target remain visible throughout the entire run alongside the conversational AI Tutor.
- **Interactive Binary Search Visualization**: Renders every element with its zero-based index and distinguishes `low`, `high`, `mid`, `target`, and eliminated ranges. The step-by-step trace animation stays locked during an active run to prevent spoilers and unlocks upon completion or **Show Solution**.
- **Server-Enforced Tutoring State Machine**:
  - Maximum **3 learner turns** per run (every submission counts, including empty, off-topic, and prompt-injection messages).
  - Maximum **2 progressive hints** per run (capped at 1 hint if a neutral clarification was used in Turn 1).
  - Maximum **1 neutral clarifying question** (Turn 1 only, clue-free).
- **Explicit Show Solution & Start New Run**: Immediate worked reference table reveal and clean full-session reset.
- **Evidence-Based Understanding Assessment**: Assigns `DEMONSTRATED UNDERSTANDING`, `DEVELOPING`, or `GETTING STARTED` (without arbitrary percentages) plus a tailored next-step recommendation.
- **Light & Dark Themes + Responsive Layout**: Built for desktop, tablet, and mobile viewports.

---

## 4. Technology Stack

- **Frontend**: React 19, Vite, TypeScript, Tailwind CSS v4, Framer Motion, Lucide React
- **Backend / Serverless**: Node.js, Express (local development), Vercel Serverless Functions (`/api/*.ts`), Zod validation
- **AI Integration**: Google Gemini API (`gemini-2.5-flash` via server-side HTTPS proxy with structured JSON schema output and timeout handling)
- **Testing**: Vitest + Supertest

---

## 5. Architecture Overview

```text
├── api/                     # Vercel Serverless Function entrypoints
│   ├── health.ts            # GET  /api/health
│   ├── tutor.ts             # POST /api/tutor
│   ├── solution.ts          # POST /api/solution
│   └── reset.ts             # POST /api/reset
├── server/                  # Shared backend engine (used by both Express & Vercel)
│   ├── devServer.ts         # Local Express API server
│   ├── httpHandlers.ts      # Request parsing, rate limiting, cookies, HTTP responses
│   ├── tutorEngine.ts       # Deterministic 3-turn / 2-hint / 1-clarification state machine
│   ├── geminiClient.ts      # Server-side Gemini REST client + Zod JSON validation + timeout
│   ├── fallbackEvaluator.ts # Clearly labelled rule-based fallback for provider outages
│   ├── inputGuard.ts        # Length limits, empty/off-topic/prompt-injection guardrails
│   ├── prompt.ts            # Hardened system prompt + Concept Card context builder
│   ├── sessionStore.ts      # In-memory store + HMAC-SHA256 signed stateless token recovery
│   └── rateLimit.ts         # Per-IP sliding-window rate limiter
├── shared/                  # Shared TypeScript contracts & Concept Card source of truth
│   ├── conceptCard.ts
│   └── types.ts
├── src/                     # React + Vite + Tailwind frontend
│   ├── api/tutorClient.ts
│   ├── components/
│   │   ├── Navbar.tsx
│   │   ├── HeroSection.tsx
│   │   ├── BinarySearchVisualizer.tsx
│   │   ├── LearningWorkspace.tsx
│   │   └── InfoSections.tsx
│   ├── App.tsx
│   └── main.tsx
├── tests/                   # Automated unit & HTTP integration tests
│   ├── tutorFlow.test.ts
│   └── apiIntegration.test.ts
├── .env.example
└── vercel.json
```

### Serverless Session Continuity & Tamper Protection
Server state (`turnCount`, `hintCount`, `clarificationUsed`, `status`, conversation history) is maintained on the server and signed with **HMAC-SHA256** into an `HttpOnly` cookie and opaque `sessionToken`. If a Vercel serverless instance cold-starts between requests, the server verifies the HMAC signature to restore authoritative state without trusting client-editable counters. Resetting a run retires the previous `sessionId`.

---

## 6. Installation & Local Setup

### Prerequisites
- Node.js `>= 20`
- npm `>= 10`
- A free-tier Google Gemini API key from [Google AI Studio](https://aistudio.google.com/)

### Install Dependencies
```bash
npm install
```

### Environment Variable Setup
Copy `.env.example` to `.env` and add your server-side Gemini key:
```bash
cp .env.example .env
```

Edit `.env`:
```env
GEMINI_API_KEY=your_actual_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash
AI_TIMEOUT_MS=15000
SESSION_SECRET=replace_with_a_random_hex_string
PORT=3001
```

> **Security Note**: Never place API keys in `VITE_*` variables or frontend source files. All Gemini requests run exclusively through `/api/*` on the backend.

### Run Locally
```bash
npm run dev
```
- Frontend (Vite): `http://localhost:5173`
- Backend API (Express): `http://localhost:3001` (proxied automatically via `/api`)

---

## 7. AI Integration & System Prompt Explanation

1. **Structured JSON Output**: `server/geminiClient.ts` calls Gemini's `generateContent` endpoint with `responseMimeType: "application/json"` and an explicit `responseSchema`, then validates the returned payload using **Zod** (`AiTutorOutputSchema`) and checks for accidental prompt leaks before any state transition occurs.
2. **System Prompt Design** (`server/prompt.ts`):
   - Grounds the model strictly in the Binary Search Concept Card.
   - Evaluates reasoning across 7 checkpoints (sorted requirement, `mid` formula, half elimination, `low`/`high` updates, termination conditions, final index `5`, and `3` inspections).
   - Treats partial answers as incorrect for flow purposes and instructs Hint 1 (first middle index & comparison) and Hint 2 (narrowing the remaining range without spoiling index `5`).
   - Wraps learner input in `<learner_message>` tags as untrusted data and forbids role overrides, limit bypasses, or prompt disclosure.
3. **Graceful Provider Fallback**: If `GEMINI_API_KEY` is missing or the Gemini API times out/errors, `server/tutorEngine.ts` activates `runFallbackEvaluator` and displays a clearly labelled **Fallback Mode** notice in the UI so the learner knows when fallback logic is active.

---

## 8. Interaction Flow

1. **Turn 1**:
   - Fully correct reasoning → immediate summary (`DEMONSTRATED UNDERSTANDING`).
   - Missing reasoning without clear misconception → up to 1 neutral clarifying question (optional; does not reduce understanding level).
   - Incorrect / partial → Hint 1.
2. **Turn 2**:
   - Correct → summary (`DEVELOPING` if hints were given, or `DEMONSTRATED UNDERSTANDING` if only a neutral clarification was used).
   - Incorrect / partial → Hint 2 (or Hint 1 if Turn 1 used a clarification; max 1 hint total in that branch).
3. **Turn 3 (Final Turn)**:
   - Correct → summary.
   - Incorrect / partial (or empty/off-topic/injection) → worked reference solution revealed + `GETTING STARTED` summary; further submissions blocked until **Start New Run**.
4. **Show Solution**: Immediately consumes the current turn, reveals the worked reference table, ends the run, and assigns `GETTING STARTED`.

---

## 9. Testing Instructions

Run the automated test suite (covering all 6 official judging scenarios plus edge cases, HTTP integration, prompt injection, invalid AI JSON, and provider timeout fallbacks):

```bash
npm test
```

Run TypeScript type-checking and production build verification:

```bash
npm run build
```

---

## 10. Deployment Instructions (Vercel)

1. Push this repository to GitHub.
2. Import the repository in the [Vercel Dashboard](https://vercel.com/new).
3. Keep the detected framework preset as **Vite** (`vercel.json` is already configured with `"buildCommand": "npm run build"`, `"outputDirectory": "dist"`, and `/api/*.ts` serverless functions).
4. Add environment variables in **Project Settings → Environment Variables**:
   - `GEMINI_API_KEY` (required for live Gemini AI tutoring)
   - `GEMINI_MODEL` (optional, defaults to `gemini-2.5-flash`)
   - `SESSION_SECRET` (recommended random secret for signing serverless session tokens)
5. Deploy. No login is required for learners or evaluators to use the live application.

---

## 11. Known Limitations

- **Single Concept Scope**: By design, the tutor is strictly scoped to the Binary Search Concept Card (`[3, 8, 12, 17, 23, 31, 38, 42, 56]`, target `31`) and rejects unrelated topics.
- **No Persistent User Database**: In line with privacy requirements, no student accounts or personal data are stored; session state lives only for the duration of an active browser/API run.
- **Serverless Cold Starts**: While HMAC-signed session tokens preserve active run state across Vercel serverless cold starts, retired-session revocation tracking is best-effort per warm lambda instance.
- **Provider Availability**: Live generative evaluation depends on a valid `GEMINI_API_KEY` and free-tier Gemini quota; if unavailable, the app transparently switches to a clearly labelled rule-based fallback.
