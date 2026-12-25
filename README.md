# humiOS — Open-Source Hiring, Learning & ERM Platform

humiOS is an MIT-licensed, self-hostable talent acquisition, onboarding, LMS, payroll, and employee relationship management (ERM) web application built with **React 19**, **Vite 8**, **Tailwind CSS v4**, **Express**, **configurable AI (local Ollama or optional Gemini)**, and **Firebase Firestore**.

## Highlights

- **Strict Persona Isolation:** Separate workspaces for **HR & Recruiting**, **Candidates**, **Employees (Joined)**, **Leadership**, and **AI Agents**.
- **Human-in-the-Loop Hiring:** Multi-source candidate pipeline, side-by-side comparison, deterministic advisory ranking, shareable tech assessments, `.ics` interview invites, printable offer letters with candidate e-signing, and one-click hire-to-employee onboarding.
- **CSV Import / Export & Test Dataset:** Includes **15 imageless dummy candidates** in [`test-data/`](./test-data/) loadable with one click from Settings or Candidates view.
- **Employee Learning & Self-Service:** Internal video uploads or external LMS providers (Udemy, Coursera, LinkedIn Learning, YouTube), mandatory compliance checklists, attendance tracking, leave balances, per-employee payslip builder with CSV export, and annual appraisals.
- **Privacy & Integrity:** Salted SHA-256 commitments, AES-256-GCM field encryption boundary, optional blockchain anchoring, and zero raw Gov ID persistence.
- **Configurable AI Runtime:** Local **Ollama** by default (private, self-hosted) with optional **Gemini** provider switching in Settings when `GEMINI_API_KEY` is configured on the server.
- **Appearance:** Obsidian Carbon + Editorial Stone aesthetic with persistent Light/Dark mode and Compact Enterprise Table toggle.

## Quick Start (Local Dev)

```bash
npm install
cp .env.example .env
# Start local Ollama (optional if using Gemini)
ollama serve && ollama pull llama3.2
npm run dev
```

Open `http://localhost:3000`.

## Self-Hosting with Docker Compose + Ollama

```bash
docker compose up --build
```

This starts both `humios` (port `3000`) and a private `ollama` container reachable only on the internal Docker network (`http://ollama:11434`). Pull your preferred model once:

```bash
docker compose exec ollama ollama pull llama3.2
```

## Open Source, Urgent Features & Company Implementation

| Option | Cost | Details |
| :--- | :--- | :--- |
| **Open Source (MIT)** | Free | Clone, fork, self-host, and submit community issues & PRs on GitHub. |
| **Urgent Feature / Bounty** | Minimal paid contribution | Sponsor a specific GitHub issue via [Polar.sh](https://polar.sh/YOUR_ORG) or [Algora](https://algora.io) for immediate sprint delivery. |
| **Company Hosting & Implementation** | Minimal engagement fee | Work with our team to deploy, configure Ollama/Firestore/payroll, and host humiOS inside your own company infrastructure. |

See [`docs/index.html`](./docs/index.html) for the ready-to-publish static showcase site and [`docs/HOSTING_GUIDE.md`](./docs/HOSTING_GUIDE.md) for deployment & sponsorship guides.

## Contributing

Read [`CONTRIBUTING.md`](./CONTRIBUTING.md) before opening a pull request.
