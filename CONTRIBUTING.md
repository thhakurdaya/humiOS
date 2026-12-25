# Contributing to humiOS

Thank you for helping improve **humiOS**! Because humiOS is MIT-licensed and human-in-the-loop by design, please keep these principles in mind:

## Core Guidelines

1. **Human-in-the-Loop Hiring:** Never introduce autonomous AI rejection or auto-hiring flows. Decisions affecting candidates must require an explicit human action and written note on rejection.
2. **Privacy First:** Never commit API keys, secrets, personal data, or raw government ID values. Use server-side env vars and hashed/salted commitments.
3. **No Candidate Images in Test Data:** Keep records inside `test-data/` image-free so UI avatar fallbacks remain tested.
4. **Honest Offline States:** When Ollama or Gemini is unavailable, return clear HTTP errors rather than fake placeholder responses.

## Local Workflow

```bash
npm install
npm run dev       # Express + Vite middleware on port 3000
npm run lint      # TypeScript type-check (tsc --noEmit)
npm run build     # Production build (dist/ + server.js)
```

## Opening Issues

- Use **Community Feature Request** for free backlog suggestions and bug reports.
- Use **Urgent Feature Bounty** if your company needs immediate prioritization backed by a paid contribution on Polar.sh or Algora.io.

## Pull Request Checklist

- [ ] `npm run lint` passes with zero errors
- [ ] `npm run build` succeeds cleanly
- [ ] Changes preserve strict persona scoping (Candidate, Employee, HR, Leadership, AI Agents)
- [ ] Light/dark theme and compact table mode remain readable
