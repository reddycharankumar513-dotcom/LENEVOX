# Learnova Architecture & Security Overview

## System Architecture
- **Client SPA (`/src`)**: Modular feature slices under `/src/features/*` (`dashboard`, `roadmaps`, `courses`, `coding`, `ai-tools`, `career`, `payments`, `employers`, `admin`), shared domain calculations under `/src/shared/careerEngine.ts`, and Zustand workspace state in `/src/stores/useAppStore.ts`.
- **Express API (`/server.ts`, `/server/routes/apiV1.ts`)**:
  - `/api/v1/health`: Live configuration status for OpenAI, Claude, Groq, Judge0, Razorpay, and Job Shield threat checks.
  - `/api/v1/coding/execute`: Validates submission schema with Zod and dispatches to Judge0 (`JUDGE0_API_URL`) without executing arbitrary code on the Express host.
  - `/api/v1/jobs/verify`: Performs SSRF-hardened domain/DNS checks (`server/security/ssrf.ts`), RDAP domain registration lookups, and optional Google Web Risk / VirusTotal reputation checks.
  - `/api/v1/jobs/match` & `/api/v1/career/orchestrate`: Computes weighted Job Match compatibility, hard eligibility status, skill gaps, and remediation steps.
  - `/api/v1/payments/*`: Server-side Razorpay order creation using admin-configured plan prices and HMAC-SHA256 signature verification.
  - `/api/v1/admin/*`: Protected via `requireFirebaseAuth` + `requireAdminAuth` verifying Firebase ID tokens.

## Security Controls
1. **Zero Client Secrets**: All provider keys (`OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GROQ_API_KEY`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `JUDGE0_API_KEY`) stay exclusively on the backend.
2. **Firestore Isolation (`firestore.rules`)**: Deny-by-default root rule, strict `isValidId` validation, PII separated under `/users/{uid}/private/{docId}`, immutable `createdAt`/`ownerId`, and employer job publishing gated on admin `verificationStatus == 'approved'`.
3. **SSRF Defense (`server/security/ssrf.ts`)**: Blocks loopback, RFC1918 private subnets, CGNAT, link-local metadata (`169.254.169.254`), and unsafe schemes before outbound Job Shield requests.
4. **Honest Fallbacks**: Unconfigured external APIs explicitly return `configured: false` with actionable setup guidance rather than fabricated output.
