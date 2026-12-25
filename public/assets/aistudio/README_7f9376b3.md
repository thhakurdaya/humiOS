# CANHRAI

CANHRAI is an open-source, self-hostable candidate and employee relationship management package. It combines recruitment, candidate profiles, human-reviewed AI matching, employee lifecycle, attendance, leave, performance, document security, and workforce reporting in one application.

> This repository is a deployable MVP. Licensed third-party services (job-source crawling, government/education/employment verification, payroll, email/SMS, and production blockchain) are adapter boundaries rather than bundled services.

## What is included

- **Candidate persona:** profile, resume upload/extraction, job discovery, conversational apply, verification status, and personal document access.
- **HR/recruiter persona:** job management, candidate pool, ranked match queue, human decision review, interview scheduling, document vault, offers, onboarding, attendance, leave, and reviews.
- **Leadership persona:** workforce and hiring analytics.
- **AI-agent persona:** assistant, ranked matches, audit, and reports.
- **Human-in-loop policy:** AI can rank and explain but cannot make a rejection or offer decision.
- **Privacy:** AES-256-GCM encryption for sensitive values, hashed identity commitments, audit logging, and configurable data key.
- **Optional blockchain:** document hash anchoring through a local SHA-256 adapter or HTTP adapter.
- **Open-source hosting:** no runtime npm dependencies, built-in Node.js SQLite, static SPA, Docker image, and documented plugin boundaries.

## Quick start

Requirements: Node.js 22+.

```powershell
cd CANHRAI
Copy-Item .env.example .env
npm.cmd start
```

Open `http://localhost:8080`.

The local seed database is created at `data/canhrai.db`. A demo HR workspace, two candidates, jobs, applications, and employees are included.

For development:

```powershell
npm.cmd run dev
```

For tests:

```powershell
npm.cmd test
```

## Configuration

Copy `.env.example` to `.env`. The application reads environment variables in `src/config.js`.

| Variable | Purpose |
| --- | --- |
| `PORT`, `HOST` | HTTP listener |
| `DATABASE_PATH` | SQLite database file |
| `APP_DATA_KEY` | Secret used for AES-256-GCM sensitive field encryption |
| `AI_PROVIDER` | `local` or `openai-compatible` |
| `AI_API_URL`, `AI_API_KEY`, `AI_MODEL` | OpenAI-compatible provider |
| `BLOCKCHAIN_PROVIDER` | `local` or `http` |
| `BLOCKCHAIN_RPC_URL` | Optional HTTP anchor adapter |
| `PAYROLL_PROVIDER` | Payroll adapter label |

Generate a production key:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Never commit `.env` or the database key.

## Architecture

- `src/server.js`: HTTP server, REST API, static hosting, and workflow enforcement.
- `src/database.js`: SQLite schema and demo seed.
- `src/ai.js`: local deterministic rank/extraction plus optional OpenAI-compatible adapter.
- `src/privacy.js`: AES-GCM encryption and identity commitments.
- `src/blockchain.js`: local hash anchor and optional HTTP adapter.
- `public/`: dependency-free browser application.
- `test/`: API smoke and human-in-loop tests.

## API map

The browser uses the REST API under `/api`:

| Area | Endpoints |
| --- | --- |
| Jobs | `GET/POST /api/jobs`, `PATCH /api/jobs/:id` |
| Candidates | `GET/POST /api/candidates`, `GET /api/candidates/:id`, resume and footprint refresh |
| Applications | `GET/POST /api/applications`, `POST /api/applications/:id/review` |
| Interviews | `GET/POST /api/interviews` |
| Employees | `GET/POST /api/employees`, `GET /api/org` |
| Onboarding | `GET/POST /api/onboarding` |
| Attendance/leave | `GET/POST /api/attendance`, `GET/POST /api/leaves`, `PATCH /api/leaves/:id` |
| Reviews | `GET/POST /api/reviews` |
| Documents | `GET/POST /api/documents` |
| Offers | `GET/POST /api/offers`, `PATCH /api/offers/:id` |
| AI | `POST /api/ai/chat`, `POST /api/ai/rank` |
| Verification | `POST /api/verification/identity`, `/education`, `/employment` |
| Payroll | `GET /api/payslips`, `POST /api/payroll/sync` |
| Reports/audit | `GET /api/reports`, `GET /api/audit` |

## Security and responsible use

- AI ranking is advisory and includes `humanReviewRequired`.
- The review endpoint requires a named human reviewer and only accepts `approved`, `rejected`, or `hold`.
- Government IDs are encrypted and raw values are never returned by the API.
- `privacy.createCommitment` creates a salted hash commitment; it is not a complete zero-knowledge proof circuit. A production ZK proof should be implemented by a dedicated cryptography-reviewed adapter.
- The local blockchain adapter creates a SHA-256 anchor, not a public blockchain transaction. Configure `BLOCKCHAIN_PROVIDER=http` for a production chain adapter.
- Third-party job-source crawling, government ID validation, education validation, employment verification, email/SMS, and payroll require explicit provider contracts and consent.
- Put production deployments behind TLS, OIDC, network policy, secret management, backups, and centralized logging.

## Docker

```powershell
docker build -t canhrai .
docker run --rm -p 8080:8080 -e APP_DATA_KEY="<32-byte-secret>" -v canhrai-data:/app/data canhrai
```

See `docs/developer-guide.md` for customization, extension points, and internal deployment.
