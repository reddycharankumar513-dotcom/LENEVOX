# Learnova — AI Career Intelligence Platform

**Learn. Build. Prove. Get Hired.**

Learnova connects learning roadmaps, academy courses, company-aligned DSA preparation, an isolated CodeLab IDE, deterministic + AI resume review, dynamic skill assessments, mock interviews, Job Shield scam verification, Job Match scoring, application tracking, verified employer hiring, and Razorpay billing into one unified TypeScript platform.

## Architecture Summary
- **Frontend**: React 19, Vite, TypeScript, Tailwind CSS v4, React Router, Zustand, TanStack Query, Three.js (`NeuralCareerCore`), React Flow (`@xyflow/react`), Monaco Editor, Recharts.
- **Backend**: Express (`/server.ts` & `/server/routes/apiV1.ts`) serving `/api/v1/*` and Vite dev/static assets on port `3000`.
- **Database & Auth**: Firebase Authentication (Google & Email/Password) + Cloud Firestore (`firestore.rules`) + Cloud Storage (`storage.rules`).
- **Multi-Provider AI Engine** (`server/ai/engine.ts`): OpenAI, Anthropic Claude, and Groq with task-based routing, circuit breakers, timeouts, and honest unconfigured reporting when keys are absent.
- **Payments** (`server/services/payments.ts`): Razorpay Orders API, HMAC-SHA256 payment verification, and idempotent webhook verification.
- **Job Shield** (`server/services/jobShield.ts` & `server/security/ssrf.ts`): SSRF-safe HTTP validation, RDAP domain lookup, optional Google Web Risk & VirusTotal threat intelligence.
- **Code Execution** (`server/services/codeRunner.ts`): Isolated Judge0 runner integration; untrusted user code never executes on the Express server.

## Quick Start
```bash
npm install
npm test
npm run lint
npm run dev
```

Open `http://localhost:3000` (or `http://localhost:3000/app?autostart=1` for instant student workspace preview).
