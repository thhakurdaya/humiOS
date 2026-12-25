# Test Dummy Data — 15 Candidates (No Images)

This folder holds **15 isolated dummy candidate records** strictly for testing, QA, demos, and bulk ranking checks.

- **No candidate images:** `avatarUrl` is intentionally omitted on every record. The UI renders clean initials via `src/components/AvatarImg.tsx`.
- **Schema aligned:** Every entry matches `CandidateRecord` in `src/types.ts` and maps to existing job IDs in `src/data/seedData.ts`:
  - `job-staff-platform` (5 candidates)
  - `job-applied-ml` (4 candidates)
  - `job-people-partner` (4 candidates)
  - `job-legacy-mobile` (2 candidates)
- **Coverage:** All 7 `sourcePlatform` types, all 6 `humanDecision` states (with mandatory human notes on rejections/holds), varied `verificationStatus`, and assessment states.

## Files

- `candidates.json` — Raw JSON array (safe for scripts, Firestore import tools, or REST seeding).
- `candidates.ts` — Typed `TEST_CANDIDATES: CandidateRecord[]` export for tests or temporary local imports.

## Quick Usage

### 1. Validate JSON & confirm zero images
```bash
node -e "const d=require('./test-data/candidates.json'); console.log('Count:', d.length, 'With images:', d.filter(c=>c.avatarUrl).length)"
```

### 2. Import in a test or temporary dev seed
```ts
import { TEST_CANDIDATES } from '../test-data/candidates';
```

> These records are intentionally **not** auto-loaded into production `SEED_CANDIDATES` so your default workspace stays clean.
