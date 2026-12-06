# Learnova API & Setup Reference

## Key API Endpoints (`/api/v1`)
- `GET /health` — Server and external integration readiness status.
- `GET /courses`, `GET /courses/:id` — Academy catalog.
- `GET /coding/problems`, `GET /coding/problems/:id`, `GET /contests` — DSA hub & contests.
- `POST /coding/execute` — Isolated Judge0 code runner proxy.
- `POST /roadmaps/generate` — Dependency-ordered career roadmap generator.
- `POST /resume/analyze` — Consent-gated deterministic + AI resume evaluation.
- `POST /assessments/start`, `POST /assessments/submit` — Server-side answer-key evaluation.
- `POST /jobs/verify` — SSRF-safe Job Shield URL & RDAP verifier.
- `POST /jobs/match`, `POST /career/skill-gap`, `POST /career/readiness`, `POST /career/orchestrate` — Career intelligence scoring.
- `POST /interviews/respond` — AI mock interview follow-up + 6-dimension rubric scoring.
- `POST /ai/chat` — Multi-provider Learnova AI mentor.
- `GET /plans`, `POST /payments/create-order`, `POST /payments/verify`, `POST /payments/webhook` — Razorpay billing.
- `GET /admin/ai-status`, `POST /admin/ai-routing`, `POST /admin/plans` — Admin-protected configuration routes.

## Required Environment Variables (Optional Integrations)
Configure via `.env` locally or Cloud Run Secret Manager in production:
- `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GROQ_API_KEY` — Multi-provider AI engine.
- `JUDGE0_API_URL`, `JUDGE0_API_KEY` — Isolated multi-language CodeLab runner.
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` — Payment checkout & verification.
- `GOOGLE_WEB_RISK_API_KEY`, `VIRUSTOTAL_API_KEY` — Optional threat intelligence enrichment for Job Shield.
- `ADMIN_BOOTSTRAP_EMAIL` — Defaults to `charankumarreddy149@gmail.com`.

## Known Limitations & Setup Notes
- Multi-language Judge0 compilation (Python, C++, Java, Go, SQL) returns `Runner Unconfigured` until `JUDGE0_API_URL` is provided; JavaScript dry-runs execute locally inside a browser Web Worker sandbox.
- AI-powered conversational critique returns `configured: false` until at least one of OpenAI, Anthropic, or Groq API keys is configured; deterministic career readiness, resume scoring, Job Shield RDAP/DNS checks, Job Match, and Skill Gap calculations operate immediately with zero external keys.
- Live Razorpay payment checkout requires valid `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`.
