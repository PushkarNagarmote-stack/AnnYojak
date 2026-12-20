# AnnYojak — Development Phases

Build in dependency order. Each phase is complete only when its acceptance criteria work and are verified. Update Memory.md after every meaningful task and at the end of every phase.

## Phase 0 — Repository and setup
Read all docs; inspect repository; establish React/Vite/Tailwind and Flask structure; configure MongoDB; add `.gitignore`, `.env.example`, setup instructions. **Done:** frontend/backend start locally, configuration documented, no secrets committed, baseline recorded in Memory.md.

## Phase 1 — UI foundation
Build responsive app shell, navigation, role-aware demo entry, donor/recipient/admin dashboard layouts, shared design tokens and loading/empty/error states. **Done:** main routes and navigation work on desktop and mobile.

## Phase 2 — Models and seed data
Implement users, recipient profiles, batches, offers and rescue events. Seed fictional donors, batches and 6–10 recipients with varied locations, capacity, hours and availability. **Done:** repeatable seed process and working list/detail APIs.

## Phase 3 — Batch management
Build donor batch form and create/view/edit/list APIs. Capture category, quantity/unit, preparation time, storage conditions, safe deadline and pickup location. **Done:** donor can create and manage a valid batch end-to-end.

## Phase 4 — Urgency and expiry
Implement transparent configurable urgency calculation, score/label/countdown, recalculation and backend expiry enforcement. **Done:** boundary cases tested; expired batches locked from new offers and excluded from matches.

## Phase 5 — Dynamic NGO matching
Implement Haversine distance, eligibility filters (active, unit/capacity, operating hours, collection availability, distance and deadline feasibility), weighted ranking, top-three output, score breakdown and explanations. **Done:** automated tests cover eligible/ineligible cases and fewer-than-three results.

## Phase 6 — Offers and rescue chain
Implement offer creation, recipient accept/decline, valid lifecycle transitions, timestamped events and timeline UI. **Done:** demo batch can progress through listing, acceptance, collection and delivery with event history.

## Phase 7 — Map and dashboards
Implement Leaflet map, markers, detail panels, privacy-safe responses, dashboard metrics and filters. **Done:** map and dashboards use backend data and handle empty/error states.

## Phase 8 — Optional AI
Only after core functionality passes, add LLM-assisted listing parsing or score explanations with validated outputs and graceful fallback. Deterministic rules remain authoritative. **Done:** useful AI feature works without breaking core workflow.

## Phase 9 — Quality and demo readiness
Run tests/build/lint; test complete user journey and responsive layouts; review authorization, validation, secrets and errors; prepare demo data, README and presentation flow; verify Memory.md. **Done:** fresh setup works and full workflow can be demonstrated reliably.

## Suggested demo
1. Donor creates a 100-meal batch.
2. Show urgency and deadline.
3. Run matching; explain top-three scores.
4. Change quantity/deadline and show recalculation.
5. Recipient accepts the offer.
6. Update collection and delivery.
7. Show rescue timeline and impact dashboard.
8. Show an expired batch being excluded.

Do not mark a phase complete because its UI exists; acceptance criteria must be implemented and tested or manually verified.

---

## Post-MVP Expansion Roadmap (Approved 2026-12-19)

Phases 10–15 extend the verified MVP (Phases 0–9) in dependency order without altering core business rules or architecture.

## Phase 10 — Donor & NGO self-registration
Add `POST /api/auth/register` (strictly `DONOR` or `RECIPIENT` only — never `ADMIN` self-signup), duplicate-email `409`, password validation, automatic `recipient_profiles` creation for NGOs, and a **Sign Up** tab on `/login`. **Done:** new donors and NGOs can register end-to-end, immediately authenticate with JWT, participate in batch listing/matching, and pass pytest tests.

## Phase 11 — Interactive map pin picker
Build a reusable Leaflet `LocationPickerMap` component synced with validated `lat`/`lng` inputs (plus optional geolocation button with graceful fallback) and integrate it into `BatchForm` and the Phase 10 **Sign Up** form. **Done:** clicking/dragging the map updates coordinates accurately, rejects invalid coords, lints and builds cleanly.

## Phase 12 — Admin impact CSV export & org controls
Add formula-injection-safe UTF-8 CSV exports (batches, recipient capacity, rescue events) and `PATCH /api/admin/users/:id/status` for toggling organization active/inactive status (RBAC `ADMIN` only, cannot deactivate self). **Done:** admin can export CSVs and activate/deactivate organizations from `/admin`, verified by pytest tests.

## Phase 13 — Multi-language support (EN / HI / MR)
Add lightweight zero-dependency i18n context (`src/i18n/`) with English, Hindi, and Marathi translations persisted in `localStorage` and a header/landing language switcher covering navigation, landing, auth, dashboards, status/urgency labels, and disclaimers. **Done:** switching EN/HI/MR updates UI cleanly with zero missing keys, clean lint and build.

## Phase 14 — Frontend automated testing (Vitest + RTL)
Install `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`, and `jsdom`; add unit/component tests covering validation, API error/empty states, accessible badges, language switching, and form behavior per `Rules.md` §8. **Done:** `npm --prefix frontend test` runs green alongside existing pytest, ESLint, and Vite build.

## Phase 15 — Deployment prep & hackathon pitch polish
Add `backend/wsgi.py` (Waitress/Gunicorn ready), `frontend/vercel.json` (SPA rewrites), `render.yaml`, `docs/DEPLOYMENT.md` (MongoDB Atlas + env checklist), optional `seed/run_seed.py --demo-24h` flag for late-night demo presentations (without weakening matching rules), `docs/DEMO_PITCH.md` (3-minute pitch script & Q&A cheat-sheet), README updates, and final full verification (`pytest`, `vitest`, `lint`, `build`, secrets/branding audit, `Memory.md` reconciliation). **Done:** deployment artifacts, demo docs, and all test suites pass.
