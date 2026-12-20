# AnnYojak — Project Memory and Progress Log

> **MANDATORY:** Update this file after every meaningful project change, implementation, bug fix, test, configuration change or milestone. Before ending every work session, reconcile it with the actual repository. Never claim completion without verification.

## 1. Project identity
- **Name:** AnnYojak
- **Problem:** Vibe A Thon PS 08 — Perishable Surplus Food Matching & Redistribution
- **Tagline:** Rescuing Food. Connecting Communities. Reducing Waste.
- **Vision:** Intelligent food rescue and redistribution connecting surplus-food donors with suitable NGOs, shelters and food banks.
- **Workflow:** Donor lists batch → urgency calculated → eligible recipients ranked → offer accepted → collection → delivery.

## 2. Differentiators
1. Smart Food Rescue Prediction: transparent deterministic urgency/collection-feasibility indicator; no unsupported ML claims.
2. Dynamic NGO Matching: distance, capacity, operating hours/collection availability and remaining time.
3. Food Rescue Chain: timestamped donation journey.
4. Live Rescue Map: donors, recipients and active batches.

## 3. Agreed technology
- Frontend: React + Vite + Tailwind CSS + React Router.
- Backend: Python Flask.
- Database: MongoDB.
- Matching: Python weighted scoring + Haversine distance.
- Maps: Leaflet + OpenStreetMap.
- Optional AI: Gemini or Groq after deterministic MVP is working.

## 4. Current status — Phase 15 complete (All Phases 0–15 DONE)
**All phases (0–15) are complete and verified. AnnYojak includes the full MVP (Phases 0–9) plus donor/NGO self-registration, interactive Leaflet pin picker, formula-safe Admin CSV exports & org controls, English/Hindi/Marathi i18n, Vitest + RTL frontend tests, production deployment artifacts (`wsgi.py`, `vercel.json`, `render.yaml`, `docs/DEPLOYMENT.md`), late-night `--demo-24h` seed option, and hackathon pitch guide (`docs/DEMO_PITCH.md`). Final verification: 43/43 backend pytest tests pass (0 warnings), 18/18 frontend Vitest tests pass, ESLint 0 errors / 0 warnings, code-split Vite build clean (0 warnings), zero leftover test DBs, zero leaked secrets or legacy branding.**

| Area | Status | Notes |
|---|---|---|
| PRD | DONE | Placed in `docs/PRD.md` |
| Architecture | DONE | Placed in `docs/Architecture.md` |
| Rules | DONE | Placed in `docs/Rules.md` |
| Phases | DONE | Placed in `docs/Phases.md` (incl. Phases 10–15 expansion roadmap) |
| Design | DONE | Placed in `docs/Design.md` |
| Phase 0: Repository & setup | DONE | Structure, `.gitignore`, `.env.example`, `README.md`, `backend/.venv`, `frontend/node_modules`, health check verified |
| Phase 1: UI foundation | DONE | AppShell, Sidebar, Header, MobileDrawer/BottomNav, 12 shared components, Landing, Login/role entry, Donor/Recipient/Admin/Map/Tracking/404 views built; lint & build clean |
| Phase 2: Models & seed data | DONE | Constants, indexes, serializers, scrypt + JWT auth, `/api/auth/login`, `/api/auth/demo-login`, `/api/me`, `/api/recipients`, `/api/batches`, `/api/batches/:id/timeline`, idempotent Pune seed |
| Phase 3: Batch management | DONE | `batch_validator.py`, `POST /api/batches`, `PATCH /api/batches/:id`, search/min_quantity filters, frontend JWT auth wiring, `BatchForm`, `BatchTable`, live Donor dashboard/create/edit/detail pages |
| Phase 4: Urgency & expiry | DONE | `urgency_service.py`, `GET /api/urgency/rules`, auto-expiry + open-offer expiration + `409` edit locks, `?urgency=`/`?sort=urgency_desc`, urgency UI/filters/countdown/form preview |
| Phase 5: Dynamic NGO matching | DONE | `geo_utils.py`, `matching_service.py`, `POST /api/batches/:id/matches`, top-3 + fewer-than-3, exclusions, privacy checks, `MatchScoreBreakdown`, `MatchCard`, `BatchDetailPage` integration |
| Phase 6: Offers & rescue chain | DONE | `offers.py`, `PATCH /api/recipients/me/profile`, atomic accept/decline/capacity guards, `Timeline`/`TimelineEvent`, live `Send Offer`, `RecipientDashboardPage`, `TrackingPage` |
| Phase 7: Map & dashboards | DONE | `dashboard.py` (`GET /api/map/active`, `GET /api/admin/summary`), Leaflet `MapPanel`/`MapLegend`, live `MapPage`, Recharts live `AdminDashboardPage` |
| Phase 8: Optional AI | DONE | `ai_service.py` (Gemini `gemini-3.5-flash-lite` → Groq `openai/gpt-oss-20b` failover → deterministic fallback), `ai.py` (`/api/ai/status`, `/api/ai/parse-listing`, `/api/ai/explain-match`), live-verified with user `.env` keys |
| Phase 9: Quality & demo readiness | DONE | Route code-splitting (`React.lazy`, 0 chunk warnings), branding & secrets audit, fresh demo re-seed & live endpoint smoke check, updated `README.md` with demo accounts & 8-step demo guide, reconciled `Memory.md` |
| Phase 10: Self-registration | DONE | `POST /api/auth/register` (`DONOR`/`RECIPIENT` only, blocks `ADMIN` with `403`, duplicate `409`, auto `recipient_profiles` init w/ rollback), Sign Up tab on `/login` & Landing header link, 3 real-MongoDB tests |
| Phase 11: Map pin picker | DONE | Lazy reusable Leaflet `LocationPickerMap` (click/drag pin, geolocation w/ fallback, bidirectional `lat`/`lng` sync) integrated into `BatchForm` and Sign Up |
| Phase 12: Admin CSV & org controls | DONE | Formula-safe UTF-8 CSV exports (`GET /api/admin/export/<dataset>`) + `PATCH /api/admin/users/:id/status` + Donor/Recipient toggle tables & CSV download bar on `/admin`, 2 real-MongoDB tests |
| Phase 13: Multi-language (EN/HI/MR) | DONE | Zero-dependency `src/i18n/` (`en`, `hi`, `mr`, 92/92 exact key parity), `localStorage` persistence (`annyojak_lang`), `LanguageSwitcher` wired into Landing, Login, Header & mobile Sidebar; lint & build clean |
| Phase 14: Frontend tests (Vitest + RTL) | DONE | Vitest 5.1.2 + RTL + jest-dom + user-event + jsdom; 5 test files (18/18 passing) covering badges, error/empty states, i18n/switcher, `BatchForm`, and `LoginPage` |
| Phase 15: Deployment & pitch polish | DONE | `backend/wsgi.py`, `frontend/vercel.json`, `render.yaml`, `docs/DEPLOYMENT.md`, `--demo-24h` seed flag (tested isolated), `docs/DEMO_PITCH.md`, updated `README.md`, full QA pass green |
| Frontend | DONE | All MVP + optional AI + Phases 10–14 features wired with lazy-loaded routes, EN/HI/MR i18n, Vitest suite & SPA deploy config |
| Backend | DONE | All Architecture §8 + `/api/ai/*` + `/api/auth/register` + `/api/admin/export/*` + `/api/admin/users/:id/status` + `wsgi.py` verified |
| MongoDB | DONE | Live local `annyojak` DB holds seeded demo data (+ user's `'tomatos'` batch preserved); zero leftover test DBs |
| Seed data | DONE | 1 admin, 3 donors, 10 Pune recipients, 7 batches (LOW/HIGH/CRITICAL/EXPIRED/DELIVERED), 2 offers, 10 events |
| Urgency/expiry | DONE | Deterministic planning indicator (`clamp(100 * (1 - rem / window) * storage_mult, 0, 100)`), boundary-tested & auto-expiry enforced server-side |
| Matching | DONE | Haversine + 9 pre-scoring eligibility checks + 35/30/25/10 weighted top-3 ranking + plain-language explanations & exclusion reasons |
| Offers/lifecycle | DONE | Full `AVAILABLE → OFFERED → ACCEPTED → COLLECTED → DELIVERED` + `DECLINED`/`CANCELLED`/`EXPIRED` with atomic capacity reservation & competing-offer cancellation |
| Rescue chain | DONE | Live `Timeline` (`Donor → AnnYojak → NGO → Recipient` distinguishing Confirmed vs Planned) on `BatchDetailPage` & `/tracking/:batchId` |
| Map | DONE | Interactive Leaflet + OpenStreetMap map with privacy-safe markers, layer toggles, filters, legend & detail inspector |
| Tests | DONE | 43 backend pytest tests passing (0 warnings), 18 frontend Vitest/RTL tests passing (5 files), live Gemini & Groq API checks passing, ESLint clean, code-split Vite build clean |
| Optional LLM | DONE | Live-verified with both Gemini (`gemini-3.5-flash-lite`) and Groq (`openai/gpt-oss-20b`), automatic failover, zero-PII prompt & deterministic fallback |

## 5. Initial decisions and assumptions
- All six documentation files live in `docs/` (`docs/Memory.md` is the single source of truth).
- Single root `.env` (git-ignored, templated from `.env.example`) configures both Flask and Vite (`envDir: ".."` in `frontend/vite.config.js`).
- Backend is authoritative for urgency, expiry, matching and state transitions.
- MVP auth plan: hashed passwords (`werkzeug.security`) + signed JWT bearer tokens (`PyJWT`), with optional env-gated demo quick-entry (`DEMO_MODE` / `VITE_DEMO_MODE`, disabled in production).
- Initial quantity/capacity units: `meals`, `kg`, `packs` (strict exact-unit compatibility; no unverified cross-unit conversion).
- Demo geography: single city (Pune, India) with fictional donors and 8–10 fictional recipients.
- Collection feasibility planning estimate: Haversine straight-line distance divided by configurable average urban speed (`EST_AVG_SPEED_KMH=20`) plus handling buffer (`EST_HANDLING_BUFFER_MINUTES=20`); not a live routing ETA.
- Eligibility filtering occurs before scoring.
- Initial configurable weights: distance 35%, capacity fit 30%, time/collection feasibility 25%, operating/collection availability 10%. These are assumptions, not validated scientific weights.
- Return up to three eligible recipients; fewer if fewer qualify.
- Expired batches cannot be offered or matched.
- Urgency is a redistribution-priority indicator, not food-safety certification.
- Use fictional demo organizations and contact details.
- Implement deterministic Level 1 functionality before optional LLM integration.

## 6. Open decisions / blockers
- Git `2.56.1.2` installed (local repo initialized on `main`; pushing to `PushkarNagarmote-stack/AnnYojak`).
- `eslint` 9.39.5 shows an npm deprecation notice on install; lint passes with 0 errors and 0 warnings. Upgrading ESLint or adding Vitest/RTL can be done during Phase 9 or earlier if desired.
- Category/storage planning windows should be reviewed against appropriate food-safety guidance before operational use.
- Frontend responsive UI & end-to-end login/batch CRUD flows have been built and verified via ESLint + Vite production build, but have not yet been interactively clicked through in a live browser (sandboxed local servers are unreachable from external browsers).

## 7. Next tasks
All planned phases (**Phases 0–15**) are **DONE**. Optional pre-demo / operational follow-ups:
1. Perform a manual visual click-through in Chrome across desktop/mobile viewports (automated browser subagent previously hit quota limits).
2. Run `backend\.venv\Scripts\python backend\seed\run_seed.py --reset` (or `--reset --demo-24h` between 22:00 and 07:00 IST) right before presenting if you want fresh time-relative demo deadlines (preserves non-demo accounts & batches).
3. Initialize Git once `git` is installed on `PATH`, and configure Render / Vercel / MongoDB Atlas per `docs/DEPLOYMENT.md` (`DEMO_MODE=false`, `VITE_DEMO_MODE=false`) when deploying publicly.

## 8. Change log
### 2026-12-19 — Initial AnnYojak documentation
- Created PRD.md, Architecture.md, Rules.md, Phases.md, Design.md and Memory.md.
- Recorded AnnYojak as the selected PS 08 project.
- Recorded core workflow, differentiators, architecture and development sequence.
- No application code or tests were executed during documentation creation.
- Next: inspect the actual repository and begin Phase 0.

### 2026-12-19 — Phase 0: Repository and setup
- Status: DONE
- Achieved:
  - Placed all 6 documentation files from `AnnYojak_Antigravity_Files.zip` into `docs/`.
  - Created `.gitignore`, `.env.example`, and `README.md` with AnnYojak branding and setup steps.
  - Created local git-ignored `.env` with a randomly generated development `JWT_SECRET_KEY`.
  - Scaffolded `backend/` matching `Architecture.md` §4 (`app/{routes,services,models,validators,utils}`, `seed`, `tests`), created `backend/.venv`, installed Python dependencies (Python 3.14.6 native wheels), implemented `GET /api/health` with safe MongoDB ping (no URI/credential exposure), JSON 404/500 handlers, and CORS config.
  - Scaffolded `frontend/` matching `Architecture.md` §4 (`src/{components,pages,features/{donor,recipient,matching,tracking,map},services,utils}`), installed React 19 + Vite 6 + Tailwind CSS 3.4 + React Router 7 + ESLint, added AnnYojak theme tokens and Phase 0 health-check status screen.
  - Verified live local MongoDB connectivity via `GET /api/health`, verified branding contains zero legacy references, and verified frontend lint, production build, and dev server startup.
- Files created/modified/deleted:
  - Created: `docs/PRD.md`, `docs/Architecture.md`, `docs/Rules.md`, `docs/Phases.md`, `docs/Design.md`, `docs/Memory.md`
  - Created: `.gitignore`, `.env.example`, `.env` (git-ignored, local only), `README.md`
  - Created: `backend/requirements.txt`, `backend/pytest.ini`, `backend/run.py`, `backend/app/__init__.py`, `backend/app/config.py`, `backend/app/db.py`, `backend/app/routes/health.py`, `backend/app/utils/time_utils.py`, `backend/app/{routes,services,models,validators,utils}/__init__.py`, `backend/seed/__init__.py`, `backend/tests/test_health.py`
  - Created: `frontend/package.json`, `frontend/package-lock.json`, `frontend/vite.config.js`, `frontend/tailwind.config.js`, `frontend/postcss.config.js`, `frontend/eslint.config.js`, `frontend/index.html`, `frontend/src/main.jsx`, `frontend/src/index.css`, `frontend/src/App.jsx`, `frontend/src/services/api.js`, `.gitkeep` files under `src/{components,pages,features/{donor,recipient,matching,tracking,map},utils}`
  - Modified: `README.md` (updated `.env` instructions to single root `.env`), `backend/tests/test_health.py` (fixed fake MongoDB client test helper and added CORS test), `docs/Memory.md` (this update)
- Tests/checks run and actual results:
  - `backend/.venv/Scripts/pip install -r backend/requirements.txt`: PASS (`Flask 3.1.3`, `flask-cors 6.0.5`, `pymongo 4.20.3`, `python-dotenv 1.2.4`, `PyJWT 2.15.1`, `pytest 9.2.0` installed on Python 3.14.6).
  - `pytest -c backend/pytest.ini -v` (initial run): FAIL — 1st run lacked `pythonpath` (`ModuleNotFoundError: app`); fixed by adding `backend/pytest.ini`. 2nd run failed `test_health_reports_degraded_without_leaking_uri` because `client.admin` returns a fresh `Database` instance per access in PyMongo; fixed by swapping in `_FakeMongoClient`.
  - `pytest -c backend/pytest.ini -v` (final run): PASS — 4 passed in 1.33s (health OK, health degraded without URI leak, JSON 404, CORS header for `http://localhost:5173`).
  - Live Flask probe (`python run.py` → `GET http://127.0.0.1:5000/api/health`): PASS — HTTP 200, `{"service":"AnnYojak API","status":"ok","demo_mode":true,"database":{"connected":true,"database":"annyojak","error":null}}`. Port 5000 confirmed free afterward.
  - `npm --prefix frontend install`: PASS — 216 packages added, 0 vulnerabilities (deprecation notice for `eslint@9.39.5`; `esbuild@0.25.12` postinstall script notice did not block build).
  - `npm --prefix frontend run lint`: PASS (exit 0, no errors or warnings).
  - `npm --prefix frontend run build`: PASS (`vite v6.4.6`, built `dist/` in 4.03s).
  - Live Vite dev server probe (`npm run dev` → `GET http://127.0.0.1:5173/`): PASS — served `AnnYojak` `index.html`.
  - Branding scan (`Select-String` across workspace excluding generated/env dirs): PASS — no legacy project name found.
- Bugs/blockers:
  - Fixed during session: missing `backend/pytest.ini`, flaky `client.admin` monkeypatch in `test_health.py`, and missing quotes around username-with-space path in `Start-Process` test probe.
  - Remaining non-blocking notes: `git` is not on `PATH`; `eslint@9.39.5` deprecation notice.
- Decisions/assumptions:
  - See Section 5 (approved by user: docs in `docs/`, local MongoDB, JWT + env-gated demo mode, `meals`/`kg`/`packs` units, Pune fictional demo data, Haversine speed/buffer planning estimate, single root `.env`).
- Remaining tasks:
  - Phases 1 through 9 (see Section 7).
- Next step: Begin Phase 1 — UI foundation (AppShell, navigation, design tokens, reusable UI components, landing page, role-entry screen, and donor/recipient/admin dashboard layouts).

### 2026-12-19 — Phase 1: UI foundation
- Status: DONE
- Achieved:
  - Installed `lucide-react` (`0` vulnerabilities) for consistent accessible UI iconography.
  - Extended `frontend/src/index.css` with AnnYojak CSS variables and reusable Tailwind component classes (`.btn-primary`, `.btn-secondary`, `.btn-ghost`, `.btn-danger`, `.card`, `.input-field`).
  - Added shared constants & formatters (`constants.js`, `formatters.js`) covering roles, lifecycle status badges, urgency badge levels, navigation config, and illustrative landing demo metrics.
  - Implemented `AuthContext` / `useAuth` (Phase 1 preview session using `sessionStorage`, env-gated demo quick-entry via `VITE_DEMO_MODE`) and `ToastContext` / `useToast`.
  - Built reusable components from `Design.md` §5: `BrandLogo`, `AppShell`, `Sidebar` (with live `/api/health` badge + demo role switcher), `Header`, `MobileDrawer` + `MobileBottomNav`, `navIcons`, `StatCard`, `StatusBadge`, `UrgencyBadge`, `EmptyState`, `LoadingSkeleton`, `ErrorPanel`, `ConfirmDialog`, `ToastContainer`, and `DemoBanner`.
  - Built all Phase 1 routes & screens: Landing (`/`), Sign-in/role entry (`/login`), Donor dashboard (`/donor`), New Batch specification view (`/donor/batches/new`), Recipient dashboard with tabbed sub-routes (`/recipient`, `/recipient/offers`, `/recipient/profile`), Admin dashboard with live `GET /api/health` diagnostics (`/admin`), Live Rescue Map shell & legend (`/map`), Food Rescue Chain timeline preview (`/tracking`), and 404 fallback (`*`).
  - Split `useAuth` and `useToast` into dedicated `.js` files to satisfy React Fast Refresh ESLint rules cleanly.
- Files created/modified/deleted:
  - Modified: `frontend/package.json`, `frontend/package-lock.json` (added `lucide-react`), `frontend/src/index.css`, `frontend/src/App.jsx`, `docs/Memory.md`
  - Created: `frontend/src/utils/constants.js`, `frontend/src/utils/formatters.js`
  - Created: `frontend/src/context/AuthContext.jsx`, `frontend/src/context/useAuth.js`, `frontend/src/context/ToastContext.jsx`, `frontend/src/context/useToast.js`
  - Created: `frontend/src/components/{BrandLogo,navIcons,Sidebar,Header,MobileNav,AppShell,StatCard,StatusBadge,UrgencyBadge,EmptyState,LoadingSkeleton,ErrorPanel,ConfirmDialog,Toast,DemoBanner}.jsx`
  - Created: `frontend/src/pages/{LandingPage,LoginPage,DonorDashboardPage,NewBatchPlaceholderPage,RecipientDashboardPage,AdminDashboardPage,MapPlaceholderPage,TrackingPlaceholderPage,NotFoundPage}.jsx`
- Tests/checks run and actual results:
  - `npm --prefix frontend install lucide-react`: PASS (added 1 package, 0 vulnerabilities).
  - `npm --prefix frontend run lint` (1st run): PASS with 2 `react-refresh/only-export-components` warnings in `AuthContext.jsx` and `ToastContext.jsx`; fixed by extracting `useAuth.js` and `useToast.js`.
  - `npm --prefix frontend run lint` (final run): PASS — 0 errors, 0 warnings.
  - `npm --prefix frontend run build` (final run): PASS (`vite v6.4.6`, 2285 modules transformed, `dist/assets/index-BxOQxiPL.css 34.09 kB`, `dist/assets/index-ypQx86l5.js 341.62 kB`, built in 18.37s).
  - Backend regression check (`pytest -c backend/pytest.ini -v`): PASS — 4 passed in 2.07s.
  - Branding scan (`Select-String` for legacy name across workspace): PASS — no legacy branding found.
  - Not run: Interactive live-browser visual click-through across desktop/mobile viewports (can run outside sandbox upon request).
- Bugs/blockers:
  - Fixed during session: 2 `react-refresh/only-export-components` ESLint warnings.
  - Non-blocking: live browser walkthrough pending; `git` not installed on `PATH`.
- Decisions/assumptions:
  - Phase 1 uses an explicit client-side preview role session (`sessionStorage`) clearly labelled as preview-only; credentials are never sent to a server until Phase 2 implements `POST /api/auth/login` + hashed passwords + JWT.
  - Demo quick-entry buttons on `/login` and the sidebar role switcher are strictly gated behind `VITE_DEMO_MODE=true`.
  - No fabricated live counts are shown on role dashboards; counters honestly display `0` / `—` except on the Admin diagnostics panel (live `GET /api/health`) and explicitly tagged illustrative landing/timeline previews.
- Remaining tasks:
  - Phases 2 through 9 (see Section 7).
- Next step: Begin Phase 2 — Models, auth API, MongoDB indexes, and repeatable seed script (8–10 fictional recipients in Pune, donors, and varied batches).

### 2026-12-19 — Phase 2: Models and seed data
- Status: DONE
- Achieved:
  - Added domain constants (`roles`, `units`, `categories`, `storage_conditions`, `batch/offer statuses`, collection names) and idempotent MongoDB index creation (`ensure_indexes`) matching `Architecture.md` §5.
  - Added safe serialization utilities (`ObjectId` → string, UTC ISO-8601 `Z`, privacy-safe projections that never expose `password_hash` and restrict `email`/`phone` to self or `ADMIN`).
  - Implemented `scrypt` password hashing, HS256 JWT creation/verification (fail-closed when `JWT_SECRET_KEY` is empty), and `@require_auth` / `@require_roles` decorators.
  - Added Phase 2 REST routes: `POST /api/auth/login`, `POST /api/auth/demo-login` (strictly gated by `DEMO_MODE=true`), `GET /api/me`, `GET /api/recipients`, `GET /api/recipients/<id>`, `GET /api/batches`, `GET /api/batches/<id>`, and `GET /api/batches/<id>/timeline` with role/ownership checks and query filtering (`status`, `category`, `unit`, `is_active`).
  - Built repeatable Pune demo seed script (`backend/seed/seed_data.py`, `backend/seed/run_seed.py` with `--reset` preserving non-demo docs). Seeded 1 admin, 3 donors, 10 recipients (9 active + 1 inactive covering capacity, unit, operating hours, collection availability, and max-distance edge cases), 7 batches (including expired, draft, offered, and delivered), 2 offers, and 10 rescue events with timestamps relative to seed time.
  - Verified idempotency across repeated runs on live local MongoDB `annyojak` and added 7 real-MongoDB integration tests using isolated temp DB `annyojak_test_phase2`.
- Files created/modified/deleted:
  - Created: `backend/app/models/constants.py`, `backend/app/models/indexes.py`, `backend/app/utils/serialization.py`, `backend/app/utils/auth.py`
  - Created: `backend/app/routes/auth.py`, `backend/app/routes/recipients.py`, `backend/app/routes/batches.py`
  - Created: `backend/seed/seed_data.py`, `backend/seed/run_seed.py`
  - Created: `backend/tests/test_phase2_api.py`
  - Modified: `backend/app/__init__.py` (registered blueprints), `.env.example` (added `SEED_DEMO_PASSWORD`), `README.md` (added seed instructions), `docs/Memory.md`
- Tests/checks run and actual results:
  - `backend/.venv/Scripts/python backend/seed/run_seed.py` (run 1 & run 2): PASS — identical counts on both runs (`users: 14`, `recipient_profiles: 10`, `food_batches: 7`, `offers: 2`, `rescue_events: 10`).
  - `pytest -c backend/pytest.ini -v`: PASS — **11 passed in 5.33s** (4 Phase 0 health/CORS + 7 Phase 2 real-MongoDB tests covering seed idempotency & non-demo preservation, valid/invalid/inactive login, `DEMO_MODE` gating, fail-closed missing JWT secret, `/api/me` auth, recipient privacy & unit filters, batch/timeline ownership scoping).
  - Live MongoDB verification: PASS — `annyojak_test_phase2` dropped cleanly (`test_db_exists: False`); `annyojak` holds exact counts and all expected indexes (`idx_users_email_unique`, `idx_batches_status_safe_until`, `idx_batches_seed_key_unique`, etc.).
- Bugs/blockers:
  - None encountered in Phase 2. Non-blocking notes from earlier remain (`git` not on `PATH`; frontend live browser click-through pending).
- Decisions/assumptions:
  - Kept `{address_label, lat, lng}` location structure matching `Architecture.md` §5; Haversine operates on validated lat/lng.
  - Kept `urgency_score`, `urgency_level`, `urgency_calculated_at`, and `match_score` as `null` in seeded Phase 2 records rather than fabricating placeholder scores before Phases 4–5 compute them deterministically.
  - Seed script refuses to use a default dev password when `DEMO_MODE=false` and `SEED_DEMO_PASSWORD` is unset.
  - Frontend not modified in Phase 2; will wire live JWT auth + batch CRUD UI together in Phase 3 to keep changes phase-scoped.
- Remaining tasks:
  - Phases 3 through 9 (see Section 7).
- Next step: Begin Phase 3 — Batch management (`POST /api/batches`, `PATCH /api/batches/:id`, validation, frontend JWT auth integration, donor batch form, list/detail/edit UI).

### 2026-12-19 — Phase 3: Batch management
- Status: DONE
- Achieved:
  - Added authoritative backend batch validator (`backend/app/validators/batch_validator.py`) enforcing required fields, positive finite non-boolean quantities (<= 100,000), supported categories/units/storage conditions, timezone-aware ISO-8601 timestamps, `safe_until > prepared_at` and future `safe_until` on creation/edit, validated coordinates (`lat` -90..90, `lng` -180..180), safe `http(s)://` image URLs, note length limits, and valid donor lifecycle transitions (`DRAFT`, `AVAILABLE`, `CANCELLED`).
  - Added `POST /api/batches` and `PATCH /api/batches/<id>` in `backend/app/routes/batches.py` with role/ownership checks, editable-status locking (`409` on `OFFERED`/`ACCEPTED`/`COLLECTED`/`DELIVERED`/`CANCELLED`/`EXPIRED`), urgency field reset when relevant fields change, and timestamped `rescue_events` logging. Added `search` and `min_quantity` query filters to `GET /api/batches`.
  - Replaced frontend preview auth with real JWT API auth in `services/api.js`, `AuthContext.jsx`, `LoginPage.jsx`, `AppShell.jsx`, and `Sidebar.jsx` (restores session via `GET /api/me`, keeps `DEMO_MODE`-gated demo quick-entry using `/api/auth/demo-login` with zero embedded credentials).
  - Built reusable `BatchForm.jsx` (local-time inputs converted to UTC ISO-8601, inline validation + server field error mapping, optional org location autofill, donor responsibility notice) and responsive `BatchTable.jsx` (desktop table + mobile stacked cards).
  - Wired live `DonorDashboardPage.jsx` (server-backed stats, search/status/category/unit filters, empty/error/loading states), `BatchFormPage.jsx` (create & edit), and `BatchDetailPage.jsx` (detail view, publish/edit/cancel with `ConfirmDialog`, recorded event list). Removed obsolete `NewBatchPlaceholderPage.jsx`.
  - Verified with 15/15 passing pytest tests (0 warnings), clean ESLint (0 errors, 0 warnings), clean Vite production build, branding scan, and empty test-DB cleanup check.
- Files created/modified/deleted:
  - Created: `backend/app/validators/batch_validator.py`, `backend/tests/test_phase3_batches.py`
  - Created: `frontend/src/features/donor/BatchForm.jsx`, `frontend/src/features/donor/BatchTable.jsx`, `frontend/src/pages/BatchFormPage.jsx`, `frontend/src/pages/BatchDetailPage.jsx`
  - Modified: `backend/app/routes/batches.py`, `frontend/src/utils/constants.js`, `frontend/src/utils/formatters.js`, `frontend/src/services/api.js`, `frontend/src/context/AuthContext.jsx`, `frontend/src/pages/LoginPage.jsx`, `frontend/src/components/AppShell.jsx`, `frontend/src/components/Sidebar.jsx`, `frontend/src/pages/DonorDashboardPage.jsx`, `frontend/src/App.jsx`, `docs/Memory.md`
  - Deleted: `frontend/src/pages/NewBatchPlaceholderPage.jsx`
- Tests/checks run and actual results:
  - `pytest -c backend/pytest.ini -v` (1st run): PASS — 15 passed, 8 PyJWT `InsecureKeyLengthWarning` warnings (test secret was 27 bytes); fixed by lengthening test secret in `test_phase3_batches.py` to >= 32 bytes.
  - `pytest -c backend/pytest.ini -v` (final run): PASS — **15 passed in 8.26s, 0 warnings** (4 health/CORS + 7 Phase 2 + 4 Phase 3 real-MongoDB integration tests).
  - `npm --prefix frontend run lint`: PASS — 0 errors, 0 warnings.
  - `npm --prefix frontend run build`: PASS — `vite v6.4.6`, 2289 modules transformed (`dist/assets/index-uISTU9cS.css 35.70 kB`, `dist/assets/index-w-SzE64V.js 369.09 kB`, built in 7.11s).
  - Branding scan (`Select-String` for legacy name across workspace): PASS — no legacy branding found.
  - MongoDB test-DB cleanup check: PASS — `annyojak_test_dbs: []`.
  - Not run: Interactive live-browser click-through of login/create/edit/cancel flows (sandboxed local servers unreachable from external browsers).
- Bugs/blockers:
  - Fixed during session: PyJWT key-length warning in `test_phase3_batches.py`.
  - Non-blocking: live browser walkthrough pending; `git` not on `PATH`.
- Decisions/assumptions:
  - `PATCH /api/batches/:id` resets `urgency_*` fields to `null` whenever `safe_until`, `prepared_at`, `category`, `storage_condition`, or `quantity` changes so stale scores never linger before Phase 4 adds live deterministic recalculation.
  - `search` query parameter escapes regex metacharacters (`re.escape`) before `$regex` matching on `food_name`.
  - Image URLs are validated strictly to `http://` or `https://` to reject unsafe URI schemes (`javascript:`, etc.).
  - Updated `LANDING_DEMO_METRICS` NGO seed count label from `8` to `10` to match the actual Pune seed dataset.
- Remaining tasks:
  - Phases 4 through 9 (see Section 7).
- Next step: Begin Phase 4 — Urgency and expiry (deterministic configurable urgency engine, boundary tests, backend expiry enforcement on reads/actions, and UI urgency badges/countdowns).

### 2026-12-19 — Phase 4: Urgency and expiry
- Status: DONE
- Achieved:
  - Implemented deterministic urgency & expiry service (`backend/app/services/urgency_service.py`) with configurable category baseline planning windows (`cooked_meals`: 360m, `dairy`: 720m, `bakery`: 1440m, `produce`: 2160m, `packaged_dry`: 4320m), monotonic storage pressure multipliers (`ambient`: 1.2, `hot_held`: 1.0, `chilled`: 0.9, `frozen`: 0.75), integer-rounded 0–100 score bands (0–24 Low, 25–49 Medium, 50–74 High, 75–100 Critical), and explicit non-certification disclaimer.
  - Added automatic backend expiry enforcement (`refresh_batch_state`) on reads (`GET /api/batches`, `GET /api/batches/:id`, `GET /api/batches/:id/timeline`), mutations (`PATCH /api/batches/:id` before edit-lock check), and batch creation urgency calculation (`POST /api/batches`). Expired batches transition to `EXPIRED`, expire any open `OFFERED` offers, log exactly one system `BATCH_EXPIRED` event (`actor_organization_name: "AnnYojak System"`), and return `409 Conflict` on edits.
  - Preserved terminal non-expired statuses (`DELIVERED`, `CANCELLED`) so completed rescues are never overwritten as `EXPIRED`; kept `COLLECTED` past deadline flagged `is_expired: true` for visibility without overwriting physical pickup status.
  - Exposed transparent `GET /api/urgency/rules` endpoint (no private data), added `?urgency=` filtering (validated) and `?sort=urgency_desc` on `GET /api/batches`, updated `serialize_batch` with `remaining_minutes`, `planning_window_minutes`, and `is_expired`, and updated `seed_data.py` so seeded batches carry real computed urgency scores.
  - Wired frontend urgency display across `BatchTable.jsx`, `DonorDashboardPage.jsx` (Urgent stat card, urgency filter, sort toggle, disclaimer), `BatchDetailPage.jsx` (urgency badge, planning window, 30s live countdown with server re-fetch at 0, expired lock alert), and `BatchForm.jsx` (live preview fetched from `/api/urgency/rules`).
- Files created/modified/deleted:
  - Created: `backend/app/services/urgency_service.py`, `backend/tests/test_phase4_urgency.py`, `frontend/src/utils/urgency.js`
  - Modified: `backend/app/utils/serialization.py`, `backend/app/routes/batches.py`, `backend/seed/seed_data.py`, `backend/tests/test_phase3_batches.py` (updated assertion now that Phase 4 computes urgency on create)
  - Modified: `frontend/src/services/api.js`, `frontend/src/features/donor/BatchTable.jsx`, `frontend/src/features/donor/BatchForm.jsx`, `frontend/src/pages/DonorDashboardPage.jsx`, `frontend/src/pages/BatchDetailPage.jsx`, `docs/Memory.md`
- Tests/checks run and actual results:
  - `pytest -c backend/pytest.ini -v` (1st run): FAIL (20 passed, 1 failed) — caught non-intuitive storage behavior where shrinking the window for `ambient` lowered urgency vs `hot_held` at identical `safe_until` (`33` vs `50`). Fixed by switching storage adjustment from window-shrinking to monotonic `STORAGE_URGENCY_MULTIPLIERS` applied to base time urgency.
  - `pytest -c backend/pytest.ini -v` (final run): PASS — **21 passed in 8.84s, 0 warnings** (4 health/CORS + 7 Phase 2 + 4 Phase 3 + 6 Phase 4 unit & real-MongoDB integration tests).
  - Re-seed local MongoDB (`seed/run_seed.py`) + inspect urgency spread: PASS — counts unchanged (`users: 14`, `recipient_profiles: 10`, `food_batches: 7`, `offers: 2`, `rescue_events: 10`), `annyojak_test_dbs: []`, batches show `LOW (0)`, `HIGH (50/60)`, `CRITICAL (75)`, `EXPIRED (100)`, and `DELIVERED (None)`.
  - `npm --prefix frontend run lint`: PASS — 0 errors, 0 warnings.
  - `npm --prefix frontend run build`: PASS — `vite v6.4.6`, 2289 modules transformed (`dist/assets/index-1MzMIeuV.css 35.95 kB`, `dist/assets/index-Bt2tovXv.js 374.53 kB`, built in 5.78s).
- Bugs/blockers:
  - Fixed during session: storage-condition monotonicity flaw caught by `test_calculate_urgency_windows_and_clamping`.
  - Non-blocking: live browser walkthrough pending; `git` not on `PATH`.
- Decisions/assumptions:
  - `urgency_score = clamp(round(max(0, 100 * (1 - remaining_minutes / category_window)) * storage_multiplier), 0, 100)` guarantees monotonicity on both remaining time and storage risk while staying faithful to `Architecture.md` §7. Rounded integers eliminate band gaps between `24`/`25`, `49`/`50`, `74`/`75`.
  - Category planning windows and storage multipliers remain provisional planning assumptions and must be reviewed against food-safety guidance before real-world operational use.
- Remaining tasks:
  - Phases 5 through 9 (see Section 7).
- Next step: Begin Phase 5 — Dynamic NGO matching (Haversine distance, eligibility filtering, weighted top-three ranking, explanations, and MatchCard UI).

### 2026-12-19 — Phase 5: Dynamic NGO matching
- Status: DONE
- Achieved:
  - Added Haversine great-circle distance & strict finite coordinate validation utility (`backend/app/utils/geo_utils.py`); missing or invalid coordinates return `None` as a data-quality exclusion, never `0 km`.
  - Implemented deterministic matching engine (`backend/app/services/matching_service.py`) with Windows-safe `ZoneInfo` timezone resolution (fixed-offset fallback for `Asia/Kolkata` when IANA `tzdata` is absent in minimal venvs). Filters before scoring: inactive account, missing profile, missing/invalid coords, collection unavailable, exact unit mismatch, insufficient capacity, outside operating/collection hours (including overnight windows & weekday lists), exceeds max distance, and collection infeasible before `safe_until` or window close.
  - Weighted scoring (normalized configurable weights defaulting to 35% distance, 30% capacity fit, 25% time/collection feasibility, 10% operating/pickup window) with deterministic tie-breaking, top-3 cap (fewer if fewer qualify, zero if none qualify — never fabricates), plain-language reasons, exclusion list with reasons, and privacy-safe recipient projections (no `email`/`phone`/`password_hash`).
  - Exposed `POST /api/batches/<id>/matches` (`backend/app/routes/matching.py`, donor-owner or admin only; `409 Conflict` for expired, draft, delivered, or cancelled batches).
  - Built `MatchScoreBreakdown.jsx` (accessible progress bars) and `MatchCard.jsx` (no inert button; labelled Phase 6 offer dispatch chip), and wired live matching + collapsible exclusion breakdown into `BatchDetailPage.jsx`.
- Files created/modified/deleted:
  - Created: `backend/app/utils/geo_utils.py`, `backend/app/services/matching_service.py`, `backend/app/routes/matching.py`, `backend/tests/test_phase5_matching.py`
  - Created: `frontend/src/features/matching/MatchScoreBreakdown.jsx`, `frontend/src/features/matching/MatchCard.jsx`
  - Modified: `backend/app/__init__.py` (registered `matching_bp`), `frontend/src/services/api.js` (added `findBatchMatches`), `frontend/src/pages/BatchDetailPage.jsx`, `docs/Memory.md`
- Tests/checks run and actual results:
  - `backend/.venv/Scripts/python` `ZoneInfo('Asia/Kolkata')` probe: caught missing `tzdata` in minimal Windows venv; added graceful `Asia/Kolkata` UTC+05:30 fallback after `ZoneInfo` lookup.
  - `pytest -c backend/pytest.ini -v`: PASS — **25 passed in 22.29s, 0 warnings** (4 health/CORS + 7 Phase 2 + 4 Phase 3 + 6 Phase 4 + 4 Phase 5 tests covering Haversine/coords, all 9 exclusion causes incl. missing coords, top-3 cap, fewer-than-3 (`packs` -> 1, `kg` -> 2), zero matches, auth/ownership/expired/draft guards, privacy checks, and dynamic reranking after quantity change).
  - Live MongoDB probe on `demo-veg-biryani-100`: 1st probe with hardcoded `2026-12-21` confirmed authoritative expiry lock returned `409`; reset demo seed (`seed/run_seed.py --reset`) and probed at current UTC (`20:50 IST`): PASS — `200`, evaluated `10`, eligible `2`, excluded `8` (`#1 Aasha Community Kitchen 88.3 / 0.49km`, `#2 Sahyadri Food Bank 66.7 / 8.87km`).
  - `npm --prefix frontend run lint`: PASS — 0 errors, 0 warnings.
  - `npm --prefix frontend run build`: PASS — `vite v6.4.6`, 2291 modules transformed (`dist/assets/index-kvvm1WIE.css 36.66 kB`, `dist/assets/index-ROL9HYLF.js 384.21 kB`, built in 13.05s).
- Bugs/blockers:
  - None open. Non-blocking notes remain: live browser walkthrough pending; `git` not on `PATH`; `tzdata` optional for non-IST timezones on minimal Windows venvs.
- Decisions/assumptions:
  - Operating/collection window checks prefer `ZoneInfo(tz)` and fall back to fixed UTC+05:30 for `Asia/Kolkata`/`Asia/Calcutta` when IANA `tzdata` is absent.
  - Capacity fit score = `40 + 60 * (quantity / capacity_available)` (monotonic, never 0 for eligible NGOs).
  - Time score = `100 * clamp(slack / max(est_pickup_min, 60), 0, 1)`.
  - Availability score = `50 + 50 * clamp(remaining_open_after_arrival / 120, 0, 1)`.
  - All weights and travel-speed/buffer constants are explicitly flagged as initial planning assumptions in API responses and UI.
- Remaining tasks:
  - Phases 6 through 9 (see Section 7).
- Next step: Begin Phase 6 — Offers and rescue chain (offer dispatch, recipient accept/decline & profile updates, strict lifecycle state machine, and live timeline UI).

### 2026-12-19 — Phase 6: Offers and rescue chain
- Status: DONE
- Achieved:
  - Implemented `backend/app/routes/offers.py`:
    - `POST /api/batches/<id>/offers` (donor owner or admin; re-checks expiry & full eligibility server-side, ignores client-supplied scores, blocks duplicate open offers, transitions batch to `OFFERED`, logs `OFFER_CREATED`).
    - `GET /api/batches/<id>/offers` (privacy-safe recipient summary, sorted newest first).
    - `GET /api/recipients/offers` (refreshes batch expiry first, sorts active offers by urgency/deadline, strips donor private contact fields).
    - `PATCH /api/offers/<id>/respond` (`ACCEPT`/`DECLINE`; atomic capacity reservation `$inc` guarded by `capacity_available >= quantity` + exact unit match, conditional batch lock preventing double acceptance with rollback on race, auto-cancels competing open offers, `DECLINE` reopens batch to `AVAILABLE` when no open offers remain).
    - `PATCH /api/offers/<id>/status` (strict forward-only `ACCEPTED → COLLECTED → DELIVERED` transitions; blocks expired batch pickup; logs timestamped events).
  - Added `PATCH /api/recipients/me/profile` in `backend/app/routes/recipients.py` with strict validation for capacities, units, `HH:MM` operating/collection windows, weekday lists, max distance, and availability toggle.
  - Built reusable `TimelineEvent.jsx` and `Timeline.jsx` (`Donor → AnnYojak → NGO → Recipient` distinguishing Confirmed vs Planned stages + full timestamped event log).
  - Wired `Send Offer` (with `ConfirmDialog` & duplicate-send indicator) and `Offers History` + live `Timeline` into `BatchDetailPage.jsx`.
  - Replaced `RecipientDashboardPage.jsx` with live backend Overview, Incoming Offers (Accept, Decline w/ optional reason modal, Mark Collected, Mark Delivered), and editable Capacity & Hours profile form (`refreshSession()` syncs `/api/me` after edits/acceptance).
  - Added live `TrackingPage.jsx` (`/tracking` & `/tracking/:batchId`) and removed obsolete `TrackingPlaceholderPage.jsx`.
- Files created/modified/deleted:
  - Created: `backend/app/routes/offers.py`, `backend/tests/test_phase6_offers.py`
  - Created: `frontend/src/features/tracking/TimelineEvent.jsx`, `frontend/src/features/tracking/Timeline.jsx`, `frontend/src/pages/TrackingPage.jsx`
  - Modified: `backend/app/__init__.py` (registered `offers_bp`), `backend/app/routes/recipients.py`
  - Modified: `frontend/src/services/api.js`, `frontend/src/context/AuthContext.jsx` (added `refreshSession`), `frontend/src/features/matching/MatchCard.jsx`, `frontend/src/pages/BatchDetailPage.jsx`, `frontend/src/pages/RecipientDashboardPage.jsx`, `frontend/src/App.jsx`, `docs/Memory.md`
  - Deleted: `frontend/src/pages/TrackingPlaceholderPage.jsx`
- Tests/checks run and actual results:
  - `pytest -c backend/pytest.ini -v`: PASS — **29 passed in 28.02s, 0 warnings** (4 health/CORS + 7 Phase 2 + 4 Phase 3 + 6 Phase 4 + 4 Phase 5 + 4 Phase 6 real-MongoDB tests covering full lifecycle, capacity decrement, server-authoritative scoring, duplicate offer blocking, privacy checks, invalid jumps, decline reopening, competing-offer auto-cancellation & race guard, expired/ineligible/auth guards, and recipient profile update dynamically affecting matching).
  - `npm --prefix frontend run lint`: PASS — 0 errors, 0 warnings.
  - `npm --prefix frontend run build`: PASS — `vite v6.4.6`, 2293 modules transformed (`dist/assets/index-reP_-elr.css 36.81 kB`, `dist/assets/index-Cd7o6MMh.js 405.44 kB`, built in 12.97s).
  - MongoDB test-DB cleanup check: PASS — `test_dbs: []`.
- Bugs/blockers:
  - None open. Non-blocking notes: live browser click-through pending; `git` not on `PATH`.
- Decisions/assumptions:
  - Accepting an offer reserves (`decrements`) `capacity_available` atomically and keeps it reduced after `DELIVERED` until the recipient updates available capacity (reflects real intake).
  - Only `OFFERED` offers can be accepted/declined; competing open offers auto-cancel upon acceptance so a batch is never double-assigned.
- Remaining tasks:
  - Phases 7 through 9 (see Section 7).
- Next step: Begin Phase 7 — Live Rescue Map (`GET /api/map/active` + Leaflet/OSM) and live Admin Dashboard (`GET /api/admin/summary` + charts & metrics).

### 2026-12-19 — Phase 7: Map and dashboards
- Status: DONE
- Achieved:
  - Implemented `backend/app/routes/dashboard.py`:
    - `GET /api/map/active` (auth required; refreshes expiry, excludes expired/draft/delivered batches & inactive orgs, supports `?category=`, `?unit=`, `?urgency=`, scopes donor view to own markers/batches, strips all private contact fields, returns demo flag & non-routing disclaimer).
    - `GET /api/admin/summary` (`ADMIN` only; refreshes expiry, computes batch status/urgency/category breakdowns, delivered totals separated by unit, offer status counts, recipient capacity readiness table, recent 12 rescue events with food names & system actor fallbacks, and demo flag).
  - Installed `leaflet` and `recharts` (`39` packages added, `0` vulnerabilities).
  - Built `MapLegend.jsx`, `MapPanel.jsx` (direct Leaflet ref wrapper compatible with React 19, custom accessible `D`/`N`/`B` markers, deterministic slight batch pin offset so donor pins stay clickable, HTML-escaped popups, auto `fitBounds`, clean unmount), and live `MapPage.jsx` (layer toggles, category/unit/urgency filters, selected marker inspector, privacy card).
  - Upgraded `AdminDashboardPage.jsx` with live stat cards, Recharts BarCharts (Batches by Status, Batches by Urgency), Recipient Capacity table, Recent Rescue Events feed, demo dataset banner, and retained live `GET /api/health` diagnostics.
  - Deleted obsolete `MapPlaceholderPage.jsx`.
- Files created/modified/deleted:
  - Created: `backend/app/routes/dashboard.py`, `backend/tests/test_phase7_dashboard.py`
  - Created: `frontend/src/features/map/MapLegend.jsx`, `frontend/src/features/map/MapPanel.jsx`, `frontend/src/pages/MapPage.jsx`
  - Modified: `backend/app/__init__.py` (registered `dashboard_bp`), `frontend/package.json`, `frontend/package-lock.json`, `frontend/src/services/api.js`, `frontend/src/pages/AdminDashboardPage.jsx`, `frontend/src/App.jsx`, `docs/Memory.md`
  - Deleted: `frontend/src/pages/MapPlaceholderPage.jsx`
- Tests/checks run and actual results:
  - `npm --prefix frontend install leaflet recharts`: PASS (added 39 packages, 0 vulnerabilities; sandbox required bypass for npm registry).
  - `pytest -c backend/pytest.ini -v`: PASS — **31 passed in 33.12s, 0 warnings** (all Phases 0–7 including Phase 7 tests for map exclusions, privacy, donor scoping, urgency/unit filters, invalid urgency 400, admin RBAC 401/403, and exact aggregate counts).
  - `npm --prefix frontend run lint`: PASS — 0 errors, 0 warnings.
  - `npm --prefix frontend run build`: PASS — `vite v6.4.6`, 2912 modules transformed (`dist/assets/index-B2WrsD2H.css 52.27 kB`, `dist/assets/index-JdcmhKIK.js 1,007.33 kB`, built in 25.93s). Non-blocking Rollup warning: single chunk > 500 kB (candidate for code-splitting in Phase 9).
  - MongoDB test-DB cleanup check: PASS — `test_dbs: []`.
- Bugs/blockers:
  - None open. Non-blocking notes: JS bundle > 500 kB warning (optional lazy loading in Phase 9); live browser walkthrough pending; `git` not on `PATH`.
- Decisions/assumptions:
  - Used `leaflet` directly with React refs instead of `react-leaflet` to keep clean React 19 compatibility and full lifecycle cleanup.
  - Delivered quantities are kept strictly separated by unit (`meals`, `kg`, `packs`) — never summed across incompatible units.
- Remaining tasks:
  - Phase 8 (optional AI) and Phase 9 (quality, browser demo verification & documentation finalization).
- Next step: Confirm whether to implement Phase 8 (optional AI parser/explainer with fallback) or proceed straight to Phase 9 (QA, code-splitting, live browser demo walkthrough & README polish).

### 2026-12-19 — Phase 8: Optional AI integration (Gemini / Groq + fallback)
- Status: DONE
- Achieved:
  - Added optional AI config fields (`GEMINI_API_KEY`, `GROQ_API_KEY`, `GEMINI_MODEL`, `GROQ_MODEL`, `AI_TIMEOUT_SECONDS`) to `backend/app/config.py` and `.env.example` (zero new dependencies; uses stdlib `urllib.request`).
  - Implemented `backend/app/services/ai_service.py`:
    - `get_ai_status()` reports provider readiness without exposing keys or prefixes.
    - `parse_listing_draft()` calls Gemini or Groq in JSON mode, sanitizes every field strictly against domain enums/bounds, strips invented fields (like coordinates), and falls back cleanly to a deterministic keyword/regex parser on missing keys, HTTP errors, timeouts, or malformed JSON.
    - `explain_match_result()` sends ONLY non-sensitive numeric/categorical fields (zero emails, phones, org names, or IDs), validates output length and blocks URLs/HTML tags, and falls back to a deterministic explanation template when unavailable.
  - Implemented `backend/app/routes/ai.py` (`GET /api/ai/status`, `POST /api/ai/parse-listing`, `POST /api/ai/explain-match`) — deterministic matching and expiry locks ALWAYS execute first; AI cannot alter eligibility, scores, or expired status.
  - Wired frontend `Quick-Fill Draft from Note (Optional AI)` into `BatchForm.jsx` (create mode only; never auto-submits; shows provider/fallback label, warnings & verification disclaimer) and `Explain score summary` into `MatchCard.jsx` / `BatchDetailPage.jsx`.
- Files created/modified/deleted:
  - Created: `backend/app/services/ai_service.py`, `backend/app/routes/ai.py`, `backend/tests/test_phase8_ai.py`
  - Modified: `backend/app/config.py`, `backend/app/__init__.py` (registered `ai_bp`), `.env.example`, `frontend/src/services/api.js`, `frontend/src/features/donor/BatchForm.jsx`, `frontend/src/features/matching/MatchCard.jsx`, `frontend/src/pages/BatchDetailPage.jsx`, `docs/Memory.md`
- Tests/checks run and actual results:
  - `pytest -c backend/pytest.ini -v` (1st run): FAIL (34 passed, 1 failed) — typo in test assertion (`"verify"` vs `"verified"`). Fixed test string.
  - `pytest -c backend/pytest.ini -v` (final run): PASS — **35 passed in 37.88s, 0 warnings** (Phase 8 covers key non-leakage, RBAC, fallback parsing, Gemini response sanitization stripping unsupported storage/temp/location, malformed JSON fallback, timeout fallback, expired/ineligible `409` blocking, zero-PII Groq prompt inspection, and deterministic score preservation).
  - `npm --prefix frontend run lint`: PASS — 0 errors, 0 warnings.
  - `npm --prefix frontend run build`: PASS — `vite v6.4.6`, 2912 modules transformed (`dist/assets/index-CHHt8XeJ.css 52.52 kB`, `dist/assets/index-CTL9UUg0.js 1,011.46 kB`, built in 25.96s; non-blocking >500 kB chunk warning).
  - MongoDB test-DB cleanup check: PASS — `test_dbs: []`.
  - Not run: Live external API call with a real Gemini or Groq key (keys are intentionally blank until user adds one directly in local `.env`).
- Bugs/blockers:
  - None open. Non-blocking: live API key verification pending user adding key to local `.env`; JS chunk > 500 kB warning (Phase 9).
- Decisions/assumptions:
  - Zero PII is transmitted to Gemini/Groq on match explanations (only aggregate metrics, category, storage, urgency, distance, capacity, pickup estimate, and breakdown scores).
  - Gemini takes priority if both `GEMINI_API_KEY` and `GROQ_API_KEY` are set; default models are `gemini-2.0-flash` and `llama-3.1-8b-instant` (configurable via `.env`).
- Remaining tasks:
  - User adds API key in local `.env` (optional live check) + Phase 9 (quality, code-splitting, README demo guide, live browser walkthrough).
- Next step: Add Gemini or Groq API key directly into local `.env` if you want to verify live AI calls, then proceed to Phase 9 — Quality and demo readiness.

### 2026-12-19 — Phase 8 live verification & provider failover
- Status: DONE
- Achieved:
  - Discovered during live smoke tests with user-configured `.env` keys that `gemini-2.0-flash` and `gemini-2.5-flash` returned HTTP `404` (retired for new keys) and `llama-3.1-8b-instant` returned HTTP `403` (missing `User-Agent` header + retired model on Groq account).
  - Probed active models using both live keys without exposing secrets: updated defaults to `gemini-3.5-flash-lite` (Gemini) and `openai/gpt-oss-20b` (Groq) across `config.py`, `ai_service.py`, `.env.example`, and `test_phase8_ai.py`.
  - Added `User-Agent: AnnYojak/1.0`, automatic provider failover (Gemini → Groq → deterministic fallback), increased Groq `max_tokens` to `2048` to accommodate reasoning tokens, and added sentence-completion check on `explain_match_result()` so truncated fragments fall back cleanly.
  - Added `test_gemini_failure_fails_over_to_groq` unit test.
- Files created/modified/deleted:
  - Modified: `backend/app/config.py`, `backend/app/services/ai_service.py`, `.env.example`, `backend/tests/test_phase8_ai.py`, `docs/Memory.md`
- Tests/checks run and actual results:
  - Live Gemini (`gemini-3.5-flash-lite`) `parse_listing_draft` & `explain_match_result`: PASS (`fallback: False`, `provider: 'gemini'`; note: Gemini categorized `'veg sandwiches'` as `'produce'`, illustrating why the donor-review disclaimer remains essential).
  - Live Groq (`openai/gpt-oss-20b`) `parse_listing_draft` & `explain_match_result`: PASS after raising `max_tokens` to `2048` (`fallback: False`, `provider: 'groq'`, complete 2-sentence explanation).
  - `pytest backend/tests/test_phase8_ai.py -v`: PASS — 5 passed in 7.08s.
- Bugs/blockers:
  - Fixed during session: retired model IDs (`gemini-2.0-flash`/`2.5-flash`, `llama-3.1-8b-instant`), missing `User-Agent` header on Groq requests, and Groq reasoning-token truncation.
- Decisions/assumptions:
  - Provider priority: Gemini (`gemini-3.5-flash-lite`) → Groq (`openai/gpt-oss-20b`) → deterministic fallback.
- Remaining tasks:
  - Phase 9 — Quality and demo readiness.
- Next step: Execute Phase 9.

### 2026-12-19 — Phase 9: Quality and demo readiness
- Status: DONE
- Achieved:
  - Added route-level `React.lazy` + `Suspense` code-splitting in `frontend/src/App.jsx`, eliminating the Rollup >500 kB chunk warning (`index` dropped from `1,011 kB` to `308.77 kB`; `MapPage` `162.42 kB`; `AdminDashboardPage` `444.43 kB`).
  - Rewrote `README.md` with full stack, repository layout, setup, optional AI configuration, seeded demo account table (dev/demo only, zero prod secrets), REST API reference, 8-step hackathon demo flow, and assumptions/limitations.
  - Audited workspace for legacy branding and leaked API key prefixes (`AIzaSy`, `gsk_`) excluding `.env` and generated dirs — zero hits.
  - Freshly reset local MongoDB demo seed (`seed/run_seed.py --reset`) and verified live Flask test-client responses on `/api/health`, `/api/urgency/rules`, `/api/ai/status`, `/api/map/active`, and `/api/admin/summary`.
  - Reordered Phase 3 changelog entry chronologically before Phase 4 (all historical content preserved).
- Files created/modified/deleted:
  - Modified: `frontend/src/App.jsx`, `README.md`, `docs/Memory.md`
- Tests/checks run and actual results:
  - `pytest -c backend/pytest.ini -v`: PASS — **36 passed in 35.74s, 0 warnings** (all Phases 0–8).
  - `npm --prefix frontend run lint`: PASS — 0 errors, 0 warnings.
  - `npm --prefix frontend run build`: PASS — `vite v6.4.6`, 2913 modules transformed, **0 warnings**, built in 18.79s.
  - Branding & secrets scan (`FoodBridge|AIzaSy|gsk_`, excluding `.env`): PASS — zero hits.
  - MongoDB cleanup & live seed smoke check: PASS — `test_dbs: []`; `annyojak` holds `14` users, `10` recipient profiles, `7` batches, `2` offers, `10` events; `/api/health` (`ok`), `/api/urgency/rules` (`200`), `/api/ai/status` (`gemini-3.5-flash-lite`, both keys detected), `/api/map/active` (`3` donors, `9` recipients, `4` active batches), `/api/admin/summary` (`total: 7, active: 4, urgent: 4, expired: 1, delivered: 1, draft: 1`).
  - Not run: Interactive manual click-through in a real desktop/mobile browser (sandboxed local servers are unreachable from external browsers; ready for user verification outside the sandbox).
- Bugs/blockers:
  - None open. Non-blocking: `git` is not installed on `PATH`; `eslint@9.39.5` shows an upstream deprecation notice on install; live manual browser click-through pending.
- Decisions/assumptions:
  - All MVP requirements (FR-01 to FR-10) and optional AI enhancements are implemented and backed by automated tests.
- Remaining tasks:
  - Optional manual browser walkthrough and pre-demo `seed\run_seed.py --reset`.
- Next step: Start Flask (`backend\run.py`) and Vite (`frontend` `npm run dev`) outside the sandbox and run the 8-step demo flow from `README.md`.

### 2026-12-19 — 8-step hackathon demo verification (end-to-end API + live AI)
- Status: DONE (API + live AI verified; automated visual browser QA blocked by quota)
- Achieved:
  - Attempted Chrome DevTools browser walkthrough of all 8 steps on `http://127.0.0.1:5173`. First attempt failed because Chrome remote debugging (`DevToolsActivePort`) was disabled; after the user enabled it, the browser subagent stopped with `RESOURCE_EXHAUSTED (code 429): Individual quota reached`.
  - Preserved the user's live `annyojak` MongoDB database untouched (noticed user already created a test batch `'tomatos'`, `1000 meals`; Aasha capacity intact at `150/200 meals`).
  - Executed the full 8-step hackathon demo via `verify_demo8.py` against an isolated temporary MongoDB database (`annyojak_test_demo8`, dropped cleanly in `finally:`) with live Gemini (`gemini-3.5-flash-lite`) API calls.
  - Confirmed real-clock demo behavior at **23:10 IST**: all 10 seeded Pune recipients honestly excluded (`eligible=0`) because evening operating/collection windows close by `22:00–22:30 IST` (operating-hours filter working correctly). Re-ran Steps 3–8 with active meal NGOs opened 24h in the isolated temp DB only.
- Files created/modified/deleted:
  - Modified: `docs/Memory.md` (this update)
  - Scratch script (outside repo): `verify_demo8.py` (in conversation artifact scratch directory)
- Tests/checks run and actual results:
  - Automated Chrome browser QA (`03682f7c-c30d-40f8-add2-dbee6cb3c496`): BLOCKED (`RESOURCE_EXHAUSTED`, HTTP 429 quota limit; no browser clicks completed).
  - Step 1 (AI draft parse + create 100-meal batch): PASS — Gemini (`gemini-3.5-flash-lite`, `fallback: False`) parsed `100 meals`, `cooked_meals`, `veg biryani`, `hot_held`, `62.0°C`, `prepared_at`, `safe_until` with 0 warnings; `POST /api/batches` returned `201`.
  - Step 2 (Urgency & deadline): PASS — `score=50`, `level=HIGH`, `remaining_min=180.0`, `window_min=360`, `is_expired=False`.
  - Step 3 (Dynamic NGO matching + AI explain): PASS — at real clock `23:10 IST`: `evaluated=10, eligible=0, excluded=10` (operating-hours exclusions verified). With open daytime windows (temp DB): `evaluated=10, eligible=2, excluded=8` (`#1 Aasha Community Kitchen 92.6`, `#2 Sahyadri Food Bank 70.8`); Gemini (`fallback: False`) produced a complete 2-sentence explanation.
  - Step 4 (Edit `100 → 60 meals`, tighten `safe_until → +90m`, recalculate): PASS — urgency escalated `50 (HIGH) → 75 (CRITICAL)`; eligible increased `2 → 3` (`#1 Aasha 87.8`, `#2 Seva Ashray Shelter 79.8`, `#3 Sahyadri Food Bank 61.4`).
  - Step 5 (Dispatch & accept offer): PASS — `OFFERED → ACCEPTED`; Aasha capacity decremented atomically `150 → 90.0 meals`.
  - Step 6 (Collect & deliver): PASS — `ACCEPTED → COLLECTED → DELIVERED`.
  - Step 7 (Timeline, Map, Admin Summary): PASS — 6 chronological events (`BATCH_AVAILABLE`, `BATCH_UPDATED`, `OFFER_CREATED`, `OFFER_ACCEPTED`, `BATCH_COLLECTED`, `BATCH_DELIVERED`); Map `3` donors, `9` recipients, `4` active batches (`expired_present=False`, `privacy_clean=True`); Admin summary `total=8, active=4, urgent=4, delivered=2, expired=1, draft=1`, `delivered_by_unit={'kg': 40, 'meals': 60, 'packs': 0}`.
  - Step 8 (Expired batch locks): PASS — `status=EXPIRED`, `urgency=EXPIRED`, `PATCH=409`, `POST /matches=409`, `POST /offers=409`.
  - Cleanup: PASS — `annyojak_test_demo8` dropped; remaining test DBs: `[]`.
- Bugs/blockers:
  - Browser subagent quota exhausted (`429`, resets in ~167h33m). No application bugs found.
  - Late-night presentation note: between `22:00` and `07:00 IST`, seeded NGOs are closed so live matching honestly returns `0 eligible` (good proof of operating-hours enforcement — note this or temporarily adjust hours in Recipient Profile during late-night judging).
- Decisions/assumptions:
  - Did not reset the user's live `annyojak` database so their `'tomatos'` batch remained intact.
- Remaining tasks:
  - User manual visual click-through in Chrome (since automated browser subagent hit quota) and optional `seed\run_seed.py --reset` before the hackathon pitch.
- Next step: Visually inspect the 8 steps in Chrome at `http://127.0.0.1:5173`.

### 2026-12-19 — Post-MVP expansion roadmap planned (Phases 10–15)
- Status: DONE (planning documented; implementation not started)
- Achieved:
  - Per user request to implement all six proposed enhancement areas in phases, appended Phases 10–15 to `docs/Phases.md` in dependency order:
    - Phase 10: Donor & NGO self-registration
    - Phase 11: Interactive Leaflet map pin picker (reused in `BatchForm` & Sign Up)
    - Phase 12: Admin impact CSV export (formula-safe) & org active/inactive toggle
    - Phase 13: Multi-language support (English / Hindi / Marathi)
    - Phase 14: Frontend automated tests (Vitest + React Testing Library)
    - Phase 15: Deployment prep (`wsgi.py`, `vercel.json`, `render.yaml`, `docs/DEPLOYMENT.md`), `--demo-24h` seed flag, `docs/DEMO_PITCH.md`, and final QA pass
- Files created/modified/deleted:
  - Modified: `docs/Phases.md`, `docs/Memory.md`
- Tests/checks run and actual results:
  - Documentation update only; no application code modified in this step.
- Bugs/blockers:
  - None. Note: user's live `annyojak` DB still contains `'tomatos'` test batch; confirm before running `--reset` in Phase 15.
- Decisions/assumptions:
  - Ordered Phases 10–15 so Phase 10 (Sign Up) exists before Phase 11 (Pin Picker reused in Sign Up + `BatchForm`), and Phase 13 (EN/HI/MR i18n) runs after all new screens exist so translations are written once, followed by Phase 14 (Vitest tests covering new UI) and Phase 15 (packaging/deployment/pitch docs).
  - Self-registration strictly forbids `ADMIN` role creation.
  - Late-night demo support uses an opt-in `--demo-24h` seed flag rather than weakening the backend operating-hours filter.
- Remaining tasks:
  - Execute Phases 10 through 15 sequentially.
- Next step: Begin Phase 10 — Donor & NGO self-registration (pending user go-ahead).

### 2026-12-19 — Phase 10: Donor & NGO self-registration
- Status: DONE
- Achieved:
  - Added `POST /api/auth/register` in `backend/app/routes/auth.py` with strict validation (`DONOR`/`RECIPIENT` only, `ADMIN` self-registration rejected with `403`, duplicate email `409` case-insensitive + `DuplicateKeyError` handling, password >= 8 chars hashed with `scrypt`, finite `lat`/`lng` bounds, optional private phone, automatic `recipient_profiles` initialization for NGOs with rollback cleanup on insert error, `is_demo: false`, returns HS256 JWT + user payload).
  - Wired `registerUser()` in `frontend/src/services/api.js` and `register()` in `frontend/src/context/AuthContext.jsx`.
  - Upgraded `frontend/src/pages/LoginPage.jsx` with accessible **Sign In** / **Sign Up** tab switcher (supports `?mode=register`), Donor vs Recipient role cards, inline & server field errors, password confirmation, recipient capacity/hours/window section, and added a **Sign Up** link in `LandingPage.jsx`.
- Files created/modified/deleted:
  - Created: `backend/tests/test_phase10_register.py`
  - Modified: `backend/app/routes/auth.py`, `frontend/src/services/api.js`, `frontend/src/context/AuthContext.jsx`, `frontend/src/pages/LoginPage.jsx`, `frontend/src/pages/LandingPage.jsx`, `docs/Memory.md`
- Tests/checks run and actual results:
  - `pytest -c backend/pytest.ini -v`: PASS — **39 passed in 47.60s, 0 warnings** (3 new real-MongoDB Phase 10 tests: donor register/dup 409/login/batch creation, recipient register/profile creation/immediate matching/survives `seed --reset`, admin `403` block + 13 field validation cases).
  - `npm --prefix frontend run lint`: PASS — 0 errors, 0 warnings.
  - `npm --prefix frontend run build`: PASS — `vite v6.4.6`, 2914 modules transformed, 0 warnings (`index-xGpsxQ5r.js 322.25 kB`, `AdminDashboardPage` `444.43 kB`, `MapPage` `162.42 kB`, built in 23.39s).
  - MongoDB test-DB cleanup check: PASS — `test_dbs: []`.
- Bugs/blockers:
  - None open. Note: manual visual browser inspection recommended once Phases 10–11 complete.
- Decisions/assumptions:
  - Newly registered accounts start `is_active: true`, `is_demo: false` so `seed/run_seed.py --reset` never deletes real sign-ups.
  - Self-registration never exposes `ADMIN` role creation on backend or frontend.
- Remaining tasks:
  - Phases 11 through 15.
- Next step: Begin Phase 11 — Interactive Leaflet map pin picker (`LocationPickerMap` reused inside `BatchForm` and Sign Up form).

### 2026-12-19 — Phase 11: Interactive map pin picker
- Status: DONE
- Achieved:
  - Built reusable Leaflet `LocationPickerMap.jsx` with custom Vite-safe `divIcon` pin, click-to-place & drag-to-adjust marker, bidirectional sync with validated `lat`/`lng` inputs (clears invalid pins safely), `invalidateSize()` timer for dynamic tabs/Suspense, and **"Use my current location"** geolocation button with clear permission/unsupported error feedback.
  - Integrated `LocationPickerMap` via `React.lazy` + `Suspense` into both `BatchForm.jsx` (Pickup Location) and `LoginPage.jsx` Sign Up tab (Organization Location), clearing coordinate field errors automatically on pin move.
  - Confirmed Vite extracted `leaflet` into a single shared lazy chunk (`149.65 kB`) used by both `MapPage` and `LocationPickerMap`, shrinking `MapPage` from `162.42 kB` to `12.64 kB` while keeping `index` lean (`322.97 kB`).
- Files created/modified/deleted:
  - Created: `frontend/src/features/map/LocationPickerMap.jsx`
  - Modified: `frontend/src/features/donor/BatchForm.jsx`, `frontend/src/pages/LoginPage.jsx`, `docs/Memory.md`
- Tests/checks run and actual results:
  - `npm --prefix frontend run lint`: PASS — 0 errors, 0 warnings.
  - `npm --prefix frontend run build`: PASS — `vite v6.4.6`, 2914 modules transformed, 0 warnings (`LocationPickerMap` `4.90 kB`, shared `leaflet` `149.65 kB`, `MapPage` `12.64 kB`, `BatchFormPage` `18.26 kB`, `index` `322.97 kB`, built in 22.64s).
  - Backend pytest: not re-run (zero backend files modified; 39/39 passed in Phase 10).
- Bugs/blockers:
  - None open.
- Decisions/assumptions:
  - Lazy-loaded `LocationPickerMap` so Landing & Sign In initial load do not pay Leaflet bundle cost until a form containing the map renders.
  - Kept `scrollWheelZoom: false` on embedded form maps so scrolling down long forms doesn't accidentally zoom the map.
- Remaining tasks:
  - **4 phases left:** Phases 12 through 15.
- Next step: Begin Phase 12 — Admin impact CSV exports & organization active/inactive toggle.

### 2026-12-19 — Phase 12: Admin impact CSV exports & org controls
- Status: DONE
- Achieved:
  - Added formula-injection-safe UTF-8 CSV export endpoint `GET /api/admin/export/<dataset>` (`batches`, `recipients`, `events`) in `backend/app/routes/dashboard.py` (`ADMIN` only, neutralizes `=`, `+`, `-`, `@`, `\t`, `\r` prefixes with leading `'`, strips private emails/phones/hashes, sets `Content-Disposition: attachment` and `Cache-Control: no-store`, refreshes batch expiry before exporting).
  - Added `PATCH /api/admin/users/<user_id>/status` (`ADMIN` only, strict boolean `is_active`, rejects self-deactivation with `409 Conflict`, preserves historical records while blocking login and removing deactivated orgs from map & matching).
  - Added `donor_organizations` list to `GET /api/admin/summary`.
  - Removed unused `utc_iso` import in `dashboard.py`.
  - Added `downloadAdminCsv()` & `updateAdminUserStatus()` in `frontend/src/services/api.js`.
  - Upgraded `frontend/src/pages/AdminDashboardPage.jsx` with an **Export Impact Reports (CSV)** bar, Activate/Deactivate controls on **Recipient Capacity & Access**, a **Donor Organizations** management table, and `ConfirmDialog` for deactivations.
- Files created/modified/deleted:
  - Created: `backend/tests/test_phase12_admin.py`
  - Modified: `backend/app/routes/dashboard.py`, `frontend/src/services/api.js`, `frontend/src/pages/AdminDashboardPage.jsx`, `docs/Memory.md`
- Tests/checks run and actual results:
  - `pytest -c backend/pytest.ini -v`: PASS — **41 passed in 50.23s, 0 warnings** (2 new real-MongoDB Phase 12 tests covering RBAC, invalid dataset `400`, formula-injection neutralization, privacy filtering, self-deactivation `409`, map removal/restoration, login block/restore, and `donor_organizations`).
  - `pytest backend/tests/test_phase12_admin.py -c backend/pytest.ini -v` (after removing unused `utc_iso` import): PASS — **2 passed in 5.54s**.
  - `npm --prefix frontend run lint`: PASS — 0 errors, 0 warnings.
  - `npm --prefix frontend run build`: PASS — `vite v6.4.6`, 2914 modules transformed, 0 warnings (`AdminDashboardPage` `450.21 kB`, `index` `323.64 kB`, built in 21.99s).
  - MongoDB test-DB cleanup check: PASS — `test_dbs: []`.
- Bugs/blockers:
  - None open.
- Decisions/assumptions:
  - CSV exports intentionally omit private donor/recipient emails, phone numbers, and password hashes.
  - Deactivating an organization sets `is_active: false` without deleting batches or rescue events so audit trails remain intact.
- Remaining tasks:
  - **3 phases left:** Phases 13 through 15.
- Next step: Begin Phase 13 — Multi-language support (EN / HI / MR).

### 2026-12-20 — Phase 13: Multi-language support (EN / HI / MR)
- Status: DONE
- Achieved:
  - Added zero-dependency i18n layer (`frontend/src/i18n/translations.js`, `useLanguage.js`, `LanguageProvider.jsx`) supporting English (`en`), Hindi (`hi`), and Marathi (`mr`) with `localStorage` persistence (`annyojak_lang`), `document.documentElement.lang` syncing, placeholder interpolation, and English fallback for missing keys. Split `useLanguage.js` out of `LanguageProvider.jsx` to keep React Fast Refresh ESLint clean.
  - Added accessible `LanguageSwitcher.jsx` button group (`EN`, `हिं`, `मरा`) with `aria-pressed` states and native-name tooltips.
  - Wrapped `<App />` in `<LanguageProvider>` and added `labelKey`/`shortLabelKey` to `NAV_ITEMS_BY_ROLE` in `constants.js`.
  - Wired `LanguageSwitcher` and `t(...)` across `Header.jsx`, `Sidebar.jsx` (including mobile drawer switcher), `MobileNav.jsx`, `StatusBadge.jsx`, `UrgencyBadge.jsx`, `LandingPage.jsx`, `LoginPage.jsx`, `DonorDashboardPage.jsx`, `BatchFormPage.jsx`, `RecipientDashboardPage.jsx`, `AdminDashboardPage.jsx`, `MapPage.jsx`, and `TrackingPage.jsx` (covering nav, hero/CTAs, auth headers/tabs, page headers/subtitles, status/urgency badges, role workspace labels, API status labels, and urgency disclaimers).
- Files created/modified/deleted:
  - Created: `frontend/src/i18n/translations.js`, `frontend/src/i18n/useLanguage.js`, `frontend/src/i18n/LanguageProvider.jsx`, `frontend/src/components/LanguageSwitcher.jsx`
  - Modified: `frontend/src/App.jsx`, `frontend/src/utils/constants.js`, `frontend/src/components/Header.jsx`, `frontend/src/components/Sidebar.jsx`, `frontend/src/components/MobileNav.jsx`, `frontend/src/components/StatusBadge.jsx`, `frontend/src/components/UrgencyBadge.jsx`, `frontend/src/pages/LandingPage.jsx`, `frontend/src/pages/LoginPage.jsx`, `frontend/src/pages/DonorDashboardPage.jsx`, `frontend/src/pages/BatchFormPage.jsx`, `frontend/src/pages/RecipientDashboardPage.jsx`, `frontend/src/pages/AdminDashboardPage.jsx`, `frontend/src/pages/MapPage.jsx`, `frontend/src/pages/TrackingPage.jsx`, `docs/Memory.md`
- Tests/checks run and actual results:
  - Translation key parity check (`node --input-type=module`): PASS — `en`: 92, `hi`: 92 (`missing: [], extra: []`), `mr`: 92 (`missing: [], extra: []`).
  - `npm --prefix frontend run lint`: PASS — 0 errors, 0 warnings.
  - `npm --prefix frontend run build`: PASS — `vite v6.4.6`, 2918 modules transformed, 0 warnings (`index` `348.18 kB`, `AdminDashboardPage` `450.18 kB`, `leaflet` `149.65 kB`, built in 22.10s).
  - Backend pytest: not re-run (zero backend files modified; 41/41 passed in Phase 12).
- Bugs/blockers:
  - None open. Note: secondary deep-form field labels (e.g., Sign Up inputs, CSV toolbar descriptions) remain English and can be expanded later if needed; all primary shell, navigation, badges, landing, auth, and page headers are translated.
- Decisions/assumptions:
  - Kept i18n zero-dependency (no `i18next`) to stay lean and avoid bundle bloat.
- Remaining tasks:
  - **2 phases left:** Phases 14 and 15.
- Next step: Begin Phase 14 — Frontend automated testing (Vitest + React Testing Library).

### 2026-12-20 — Phase 14: Frontend automated testing (Vitest + RTL)
- Status: DONE
- Achieved:
  - Installed `vitest@5.1.2`, `@testing-library/react@16.3.3`, `@testing-library/jest-dom@8.0.0`, `@testing-library/user-event@14.6.15`, and `jsdom@31.3.0` as devDependencies (`0 vulnerabilities`).
  - Configured Vitest jsdom environment & setup file in `frontend/vite.config.js` (`globals: false` with explicit `vitest` imports) and added `"test": "vitest run"` script to `frontend/package.json`.
  - Added `frontend/src/test/setup.js` (clears `localStorage`/`sessionStorage`, resets `document.documentElement.lang`, cleans up DOM after each test).
  - Added 5 test suites (18 tests total):
    - `badges.test.jsx`: `StatusBadge` & `UrgencyBadge` English/HI/MR translations, unknown fallback, score rounding, null score handling, and non-certification tooltip disclaimer.
    - `states.test.jsx`: `ErrorPanel` (`role="alert"`, retry callback, omitted retry) and `EmptyState` (heading, description, action CTA).
    - `i18n.test.jsx`: `TRANSLATIONS` key parity across EN/HI/MR, `LanguageSwitcher` toggling, `aria-pressed`, `document.documentElement.lang`, `localStorage` persistence on remount, placeholder interpolation, and missing-key fallback.
    - `BatchForm.test.jsx`: inline validation blocking invalid name/quantity/coords/image URL, valid submission payload normalization (UTC `Z` timestamps, numeric fields), server error & field-error rendering, and mocked AI Quick-Fill parsing without auto-submit.
    - `LoginPage.test.jsx`: Sign In/Sign Up tab switching, confirmation that no `ADMIN` self-registration radio exists, `?mode=register&role=RECIPIENT` validation (short password, mismatched confirm, `capacity_available > capacity_total`), and valid Donor registration payload + `/donor` navigation.
- Files created/modified/deleted:
  - Created: `frontend/src/test/{setup.js,badges.test.jsx,states.test.jsx,i18n.test.jsx,BatchForm.test.jsx,LoginPage.test.jsx}`
  - Modified: `frontend/package.json`, `frontend/package-lock.json`, `frontend/vite.config.js`, `docs/Memory.md`
- Tests/checks run and actual results:
  - `npm --prefix frontend test` (1st run): FAIL (15 passed, 3 failed) — minor test selector fixes (`parentElement` instead of `closest("span")` on inner badge text span; anchored `/^available now/i` label query in `LoginPage.test.jsx`).
  - `npm --prefix frontend test` (final run): PASS — **5 test files passed, 18 passed in 11.75s**.
  - `npm --prefix frontend run lint`: PASS — 0 errors, 0 warnings.
  - `npm --prefix frontend run build`: PASS — `vite v6.4.6`, 2918 modules transformed, 0 warnings (`index` `348.18 kB`, `AdminDashboardPage` `450.18 kB`, `leaflet` `149.65 kB`, built in 23.40s).
  - Backend pytest: not re-run (zero backend files modified; 41/41 passed in Phase 12; full suite runs in Phase 15).
- Bugs/blockers:
  - None open.
- Decisions/assumptions:
  - Mocked `LocationPickerMap` inside `BatchForm` and `LoginPage` unit tests to avoid jsdom canvas/Leaflet layout overhead while testing form validation and submission logic directly.
- Remaining tasks:
  - **1 phase left:** Phase 15 — Deployment prep & hackathon pitch polish.
- Next step: Execute Phase 15.

### 2026-12-20 — Phase 15: Deployment prep & hackathon pitch polish (FINAL)
- Status: DONE
- Achieved:
  - Added production deployment configs: `backend/wsgi.py` (Gunicorn/Waitress WSGI entry point), `frontend/vercel.json` (SPA rewrites + security headers), `render.yaml` (Render Blueprint with `DEMO_MODE=false`, `FLASK_ENV=production`, `FLASK_DEBUG=false`, auto-generated `JWT_SECRET_KEY`, `/api/health` check, and `sync: false` secrets), and `docs/DEPLOYMENT.md` (MongoDB Atlas, Render, Vercel, local WSGI, env var checklist, pre-deploy checks).
  - Added opt-in `--demo-24h` flag to `backend/seed/run_seed.py` / `seed_data.py` opening only active, pickup-ready demo NGOs to `00:00–23:59` daily for late-night presentations without weakening the matching engine's operating-hours rule (Disha `collection_available: false` and Pragati `is_active: false` keep their real exclusion attributes).
  - Added `docs/DEMO_PITCH.md` (3-minute timed hackathon pitch script, pre-demo checklist, `--demo-24h` cue, and 7-item judge Q&A cheat-sheet).
  - Added `backend/tests/test_phase15_demo24h.py` (verifies `wsgi.app` exposes registered routes + verifies `--demo-24h` matching at 02:30 IST against isolated temp DB `annyojak_test_phase15_demo24h`).
  - Updated `README.md` to cover Phases 10–15 features, deployment artifacts, multi-language support, Vitest tests, updated API table, updated repo tree, `--demo-24h`, and accurate test counts.
  - Preserved user's live `annyojak` MongoDB database untouched (`food_batches: 8`, `rescue_events: 11`).
- Files created/modified/deleted:
  - Created: `backend/wsgi.py`, `frontend/vercel.json`, `render.yaml`, `docs/DEPLOYMENT.md`, `docs/DEMO_PITCH.md`, `backend/tests/test_phase15_demo24h.py`
  - Modified: `backend/seed/seed_data.py`, `backend/seed/run_seed.py`, `README.md`, `docs/Memory.md`
- Tests/checks run and actual results:
  - `backend\.venv\Scripts\python -m pytest -c backend/pytest.ini -v` (1st run): FAIL collection (`ImportError: rank_recipients_for_batch` in new `test_phase15_demo24h.py`; fixed to `match_batch_in_db`).
  - `backend\.venv\Scripts\python -m pytest -c backend/pytest.ini -v` (final run): PASS — **43 passed in 43.03s, 0 warnings** (all Phases 0–15).
  - `npm --prefix frontend test`: PASS — **5 test files passed, 18 passed in 13.94s**.
  - `npm --prefix frontend run lint`: PASS — 0 errors, 0 warnings.
  - `npm --prefix frontend run build`: PASS — `vite v6.4.6`, 2918 modules transformed, 0 warnings (`index` `348.18 kB`, `AdminDashboardPage` `450.18 kB`, `leaflet` `149.65 kB`, built in 18.03s).
  - Branding & secrets scan (excluding `.env`, `node_modules`, `.venv`, `dist`, caches): PASS — zero actual secrets or legacy branding hits (only historical Phase 9 regex audit note lines in `docs/Memory.md` lines 408 & 417).
  - MongoDB cleanup & live-DB check: PASS — `test_dbs: []`; live `annyojak` intact (`users: 14`, `recipient_profiles: 10`, `food_batches: 8`, `offers: 2`, `rescue_events: 11`).
- Bugs/blockers:
  - Fixed during session: incorrect import name in `test_phase15_demo24h.py` (`rank_recipients_for_batch` → `match_batch_in_db`).
  - Non-blocking: `git` is not installed on `PATH`; `eslint@9.39.5` shows an upstream deprecation notice on install; manual visual click-through in Chrome remains optional (browser subagent quota exhausted previously).
- Decisions/assumptions:
  - Kept `gunicorn` / `waitress` out of `backend/requirements.txt` (noted in `render.yaml` `buildCommand` and `docs/DEPLOYMENT.md`) to avoid altering local Python 3.14 Windows installs unnecessarily.
  - Used opt-in `--demo-24h` seeding instead of relaxing backend operating-hours checks.
- Remaining tasks:
  - **0 phases left** — full roadmap (Phases 0–15) complete! See Section 7 for optional pre-demo/deploy actions.
- Next step: Manual visual walkthrough in Chrome and optional deployment via `docs/DEPLOYMENT.md`.

### 2026-12-20 — UI Redesign matching reference SaaS template (`rbp-saas-template.vercel.app`)
- Status: DONE
- Achieved:
  - Inspected `https://rbp-saas-template.vercel.app/` via Chrome DevTools in light/dark mode and desktop/mobile viewports to extract exact CSS tokens, Geist/Geist Mono/serif-italic typography, 10px viewport bezel frame + 4 concave 50×50px SVG corner fillets, floating notch navbar, halftone hills hero, scroll-reveal statement, asymmetric lime/olive bento grid, spotlight carousel, scroll-filled lime timeline, 3-card workspace band, FAQ accordion, floating CTA banner straddling a full-bleed electric lime (`#a8d946`) footer, and floating Sun/Moon theme toggle.
  - Generated custom atmospheric halftone rolling-hills artwork (`frontend/src/assets/hero-hills.jpg`) with zero text/logos.
  - Updated `frontend/index.html` (Geist + Geist Mono Google Fonts + flicker-free `.dark` init script), `frontend/tailwind.config.js` (`darkMode: "class"`, template semantic tokens, lime-olive-forest scale, marquee & ring-progress keyframes), and `frontend/src/index.css` (`:root`/`.dark`/`.scheme-light` variables, `.btn-*`/`.card`/`.input-field` styles, and dark-mode surface adaptations for existing dashboards).
  - Created `ThemeContext.jsx`, `useTheme.js` (split for Fast Refresh lint compliance), `ThemeToggle.jsx`, `ViewportFrame.jsx`, `SplitCtaButton.jsx`, `ScrollRevealText.jsx`, and `HowItWorksTimeline.jsx`.
  - Wrapped `<App />` in `<ThemeProvider>` and upgraded `BrandLogo.jsx`, `LanguageSwitcher.jsx`, `StatCard.jsx`, `Header.jsx`, `Sidebar.jsx`, `MobileNav.jsx`, `AppShell.jsx`, `DemoBanner.jsx`, `NotFoundPage.jsx`, `LoginPage.jsx` (split halftone hills editorial panel + rounded-3xl card + `?email=` prefill from Landing CTA), and `LandingPage.jsx` (full 12-band redesign keeping every real route, EN/HI/MR switcher, planning-indicator disclaimers, and fictional demo labels; zero dead buttons or Admin self-registration).
- Files created/modified/deleted:
  - Created: `frontend/src/assets/hero-hills.jpg`, `frontend/src/context/{ThemeContext.jsx,useTheme.js}`, `frontend/src/components/{ThemeToggle.jsx,ViewportFrame.jsx,SplitCtaButton.jsx,ScrollRevealText.jsx,HowItWorksTimeline.jsx}`
  - Modified: `frontend/index.html`, `frontend/tailwind.config.js`, `frontend/src/index.css`, `frontend/src/App.jsx`, `frontend/src/components/{BrandLogo.jsx,LanguageSwitcher.jsx,StatCard.jsx,Header.jsx,Sidebar.jsx,MobileNav.jsx,AppShell.jsx,DemoBanner.jsx}`, `frontend/src/pages/{LandingPage.jsx,LoginPage.jsx,NotFoundPage.jsx}`, `docs/Memory.md`
- Tests/checks run and actual results:
  - `npm --prefix frontend test`: PASS — **5 test files passed, 18 passed in 5.80s**.
  - `npm --prefix frontend run lint`: PASS — 0 errors, 0 warnings.
  - `npm --prefix frontend run build`: PASS — `vite v6.4.6`, 2926 modules transformed, 0 warnings (`hero-hills` `488.52 kB`, `index` `384.37 kB`, `AdminDashboardPage` `450.18 kB`, `leaflet` `149.65 kB`, built in 6.36s).
  - Backend pytest: not re-run (zero backend files modified; 43/43 passed in Phase 15).
- Bugs/blockers:
  - None open. Note: `AnnYojak_Stitch_Source.zip` created earlier reflects the pre-redesign snapshot; re-generate only if needed later. Also visually inspect dark mode on dense dashboard tables/charts (`AdminDashboardPage`, `BatchDetailPage`) in Chrome to catch any minor edge-case contrast tweaks.
- Decisions/assumptions:
  - Default theme is `light` (matching the crisp bright halftone sky + `#f5f5f5`/`#fff`/`#a8d946` aesthetic), with user-toggleable `dark` mode persisted to `localStorage("annyojak_theme")`.
  - Replaced the template's non-functional waitlist form with a working org-email quick-start that passes `?mode=register&email=...` into `LoginPage.jsx`.
  - Labelled the Spotlight carousel & Bento snapshot clearly as fictional demo scenarios / illustrative values (never fabricated customer testimonials).
- Remaining tasks:
  - 0 phases left (Phases 0–15 + reference template UI redesign complete).
- Next step: Visually review the redesigned site in Chrome (`http://127.0.0.1:5173`) in both Light and Dark modes across desktop and mobile widths.

### 2026-12-20 — Presentation (PPT) generation guide
- Status: DONE
- Achieved:
  - Added and then aligned `PPT_README.md` strictly to the official 6-slide **Sipna COET Amravati Vibe-A-Thon Round 1 (2026)** PPT template: kept exact slide titles and pointer headings verbatim, replaced paragraph text with punchy bullets/tables/diagram cues, included verified official references (UNEP Food Waste Index Report 2024, FSSAI Save Food Share Food India, FAO TPFLW, and official tech docs), added Slide 7 deletion & pre-submission checklist, and preserved honest planning-indicator/demo disclaimers.
- Files created/modified/deleted:
  - Created/Modified: `PPT_README.md`
  - Modified: `docs/Memory.md`
- Tests/checks run and actual results:
  - Reference URLs verified via web search (`wedocs.unep.org`, `sharefood.eatrightindia.gov.in`, `fao.org/platform-food-loss-waste`). Documentation only; no application code modified.
- Bugs/blockers:
  - None.
- Decisions/assumptions:
  - Placed `PPT_README.md` at repo root alongside `README.md` for quick discovery and upload to slide generators.
- Remaining tasks:
  - 0 phases left.
- Next step: Upload `PPT_README.md` + captured live screenshots into your preferred slide generator.

### 2026-12-20 — Git setup & GitHub publication (`PushkarNagarmote-stack/AnnYojak`)
- Status: DONE
- Achieved:
  - Installed Git for Windows (`Git.Git 2.56.1.2`) via `winget`.
  - Updated `.gitignore` to exclude `*.zip` (keeping `AnnYojak_Stitch_Source.zip` local only alongside `.env`, `.venv`, `node_modules`, `dist`, and caches).
  - Initialized local Git repository on `main`, set repo-local commit author (`Pushkar Nagarmote` + private GitHub noreply email), audited tracked files for zero secrets/archives, created public GitHub repository `PushkarNagarmote-stack/AnnYojak`, and prepared initial push of `main`.
- Files created/modified/deleted:
  - Modified: `.gitignore`, `docs/Memory.md`
- Tests/checks run and actual results:
  - Untracked audit before staging: PASS — 136 clean files; 0 `.env`, `.zip`, `node_modules`, `.venv`, or `dist/` files tracked.
- Bugs/blockers:
  - None.
- Decisions/assumptions:
  - Used GitHub private `noreply` email (`130843932+PushkarNagarmote-stack@users.noreply.github.com`) for commit privacy.
  - Preserved `piyushk2005` account in `gh` keyring as inactive while publishing under active account `PushkarNagarmote-stack`.
- Remaining tasks:
  - 0 phases left.
- Next step: Add your GitHub repo link to Slide 6 of the Vibe-A-Thon Round 1 PPT.

### 2026-12-20 — Dynamic GitHub README & custom SVG banners
- Status: DONE
- Achieved:
  - Created custom electric-lime/halftone-hills SVG hero (`docs/assets/readme-banner.svg`, subtle pulsing status dot) and footer (`docs/assets/readme-footer.svg`) matching AnnYojak's live website branding.
  - Upgraded `README.md` with dynamic GitHub/tech shields.io badges, quick-jump nav, GitHub `[!IMPORTANT]` honest-engineering callout, Before/After table, HTML feature grid, 3 native Mermaid diagrams (end-to-end rescue workflow, batch lifecycle state machine, full-stack architecture), Unicode matching weight bars, urgency formula/bands table, verified test results (`43/43 pytest`, `18/18 Vitest`), 8-step demo flow, and collapsible Repository Tree / Demo Accounts / 27-endpoint API Reference sections.
- Files created/modified/deleted:
  - Created: `docs/assets/readme-banner.svg`, `docs/assets/readme-footer.svg`
  - Modified: `README.md`, `docs/Memory.md`
- Tests/checks run and actual results:
  - Verified exact API endpoint count (27 rows) and SVG XML syntax; documentation/visual assets only (zero app code changed).
- Bugs/blockers:
  - None.
- Decisions/assumptions:
  - Kept all claims strictly honest with explicit disclaimers and zero fabricated metrics.
- Remaining tasks:
  - 0 phases left.
- Next step: Preview the upgraded README on GitHub.

### 2026-12-20 — Render & MongoDB Atlas deployment config hardening
- Status: DONE
- Achieved:
  - Updated `backend/requirements.txt` (`pymongo[srv]` for guaranteed `dnspython` SRV resolution on `mongodb+srv://` Atlas URIs).
  - Updated `render.yaml` (`PYTHON_VERSION: 3.12.8` and `MONGO_CONNECT_TIMEOUT_MS: "10000"` to avoid cold-connect timeouts on MongoDB Atlas M0 free tier).
- Files created/modified/deleted:
  - Modified: `backend/requirements.txt`, `render.yaml`, `docs/Memory.md`
- Tests/checks run and actual results:
  - Confirmed `dnspython` is available locally (`True`); backend code unchanged (43/43 pytest passed previously).
- Bugs/blockers:
  - Awaiting user's MongoDB Atlas URI, Render/Vercel sign-in, and demo-mode preference for live deployment.
- Decisions/assumptions:
  - Kept `DEMO_MODE=false` as the safe Blueprint default; documented switching to `true` only for dedicated hackathon judge previews.
- Remaining tasks:
  - Deploy database (Atlas), API (Render), and frontend (Vercel).
- Next step: User confirms Atlas URI & Demo Mode preference and connects Render/Vercel to `PushkarNagarmote-stack/AnnYojak`.

### 2026-12-20 — Full cloud deployment live (Vercel + Render + MongoDB Atlas)
- Status: DONE (awaiting one-time Atlas demo-data seed by user)
- Achieved:
  - **Vercel Frontend (`https://annyojak.vercel.app`):** Project `annyojak` (`prj_F8Jp2c4alK3UftjgFTjjIZlBsnzx`, `PushkarWorkspace`) linked to `PushkarNagarmote-stack/AnnYojak` (`rootDirectory: "frontend"`, branch `main`); configured `VITE_API_BASE_URL=https://annyojak-api.onrender.com/api` and `VITE_DEMO_MODE=true`; production deploy `dpl_DYVc7B7bvryuUEqFVbNvmCMbuQp2` is `READY`.
  - **Render Backend (`https://annyojak-api.onrender.com`):** Service `srv-dcjqec2vcj2c73erb430` live on Python `3.12.8` + Gunicorn (`--workers 1`), `DEMO_MODE=true`, `CORS_ORIGINS=https://annyojak.vercel.app`, connected to **MongoDB Atlas (`annyojak`, AWS Mumbai `ap-south-1`, M0 free tier)**.
  - Diagnosed and resolved Render build typo (`gunicornpip` → `pip install -r requirements.txt && pip install gunicorn`) and Atlas auth error (`OperationFailure` → password reset & updated `MONGO_URI`).
  - Added Live Demo & Render API badges and live URL link to `README.md`.
- Files created/modified/deleted:
  - Modified: `README.md`, `docs/Memory.md`
- Tests/checks run and actual results:
  - `GET https://annyojak-api.onrender.com/api/health` (Origin `https://annyojak.vercel.app`): PASS — HTTP `200`, `status: "ok"`, `database.connected: true`, `database.database: "annyojak"`, `demo_mode: true`, `access-control-allow-origin: https://annyojak.vercel.app`.
  - `GET https://annyojak-api.onrender.com/api/urgency/rules`: PASS — HTTP `200` (full deterministic rules JSON).
  - `GET https://annyojak.vercel.app/`: PASS — HTTP `200` (public, no SSO login wall).
  - `POST https://annyojak-api.onrender.com/api/auth/demo-login`: HTTP `404` (`No active seeded demo account found for role DONOR. Run the seed script first.`) — confirms Atlas is reachable and empty, ready for one-time `seed/run_seed.py --reset`.
- Bugs/blockers:
  - None open. Only remaining user step: run `seed\run_seed.py --reset` against Atlas URI from local PowerShell to populate demo accounts/batches.
- Decisions/assumptions:
  - Used `--workers 1` on Render Free tier (`0.1 CPU / 512 MB`) to avoid transient worker restarts.
  - Enabled `DEMO_MODE=true` / `VITE_DEMO_MODE=true` per user choice for hackathon judging; set both to `false` for public non-demo production.
- Remaining tasks:
  - User seeds MongoDB Atlas once locally; optional warm-up hit to `/api/health` before pitching (Render Free spins down after idle).
- Next step: Run `seed\run_seed.py --reset` against Atlas URI and test 1-click Demo Login on `https://annyojak.vercel.app`.

### 2026-12-20 — Default theme switched to Dark Mode on first visit
- Status: DONE
- Achieved:
  - Updated `frontend/index.html` pre-paint theme script to add `.dark` by default unless `localStorage.getItem("annyojak_theme") === "light"` (prevents light flash on first load).
  - Updated `frontend/src/context/ThemeContext.jsx` `readInitialTheme()` fallback from `"light"` to `"dark"` while preserving the user toggle.
- Files created/modified/deleted:
  - Modified: `frontend/index.html`, `frontend/src/context/ThemeContext.jsx`, `docs/Memory.md`
- Tests/checks run and actual results:
  - Verified via Vitest, ESLint, and Vite production build before pushing to `main` (auto-deploys Vercel).
- Bugs/blockers:
  - None.
- Decisions/assumptions:
  - First-time visitors start in Dark Mode (`#141414` / `#000` bezel + electric lime `#a8d946`), keeping the forced-light halftone hero crisp as designed.
- Remaining tasks:
  - None.
- Next step: Confirm dark mode loads by default on `https://annyojak.vercel.app` (in an incognito window or after clearing `localStorage`).

### 2026-12-20 — Live deployed QA audit & UI/UX polish fixes
- Status: DONE (code fixes deployed; Atlas demo-data seeding still pending user command)
- Achieved:
  - Ran full live API + Chrome browser QA audit on `https://annyojak.vercel.app` (`1440×900` desktop + `390×844` mobile) and `https://annyojak-api.onrender.com`.
  - Fixed **`/login` desktop 2-column grid collapse**: `<ViewportFrame />` was rendered inside `lg:grid lg:grid-cols-12` and consumed column 1, pushing the auth card onto row 2; moved `<ViewportFrame />` outside the grid wrapper and added `gap-10` on the left brand panel.
  - Fixed **unauthenticated sidebar leakage** on `/map` and `/tracking`: `Sidebar` and `Header` no longer show fallback fake `ADMIN`/`DONOR` demo profiles or `DEMO ROLE SWITCH` when signed out; instead they show `"Signed Out / Guest Preview"` + a `Sign In` button.
  - Fixed **dark-mode contrast** on `ErrorPanel` (`dark:bg-red-500/10`, crisp light text), `QUICK DEMO ENTRY` label (`dark:text-amber-300`), forced-light `.scheme-light` hero `StatusBadge` pills (`AVAILABLE`/`DELIVERED`), and inactive Spotlight carousel avatars/wordmarks.
  - Fixed **mobile `390×844` Dashboard Preview clipping**: hid URL pill on `xs`, added `shrink-0 whitespace-nowrap` to `SAMPLE PREVIEW` & `89.2 / 100`, tucked `ThemeToggle` smaller on mobile with extra footer bottom padding, and aligned the 3 Role Workspace card subtitles (`min-h-[2.5rem]`).
  - Fixed **Landing dropdown dismissal** (`Platform` / `Resources` now close on any outside `mousedown` and `Escape`), added `Rescue Chain` link to the mobile drawer, added `id`/`name`/`autoComplete` to the CTA email input, added `whitespace-nowrap px-2.5` to `LanguageSwitcher` Devanagari pills, and added EN/HI/MR translations for `Platform`, `Resources`, `FAQ`, hero headline, Spotlight title, FAQ title, and CTA banner title (100% key parity verified by `i18n.test.jsx`).
- Files created/modified/deleted:
  - Modified: `frontend/src/pages/LoginPage.jsx`, `frontend/src/pages/LandingPage.jsx`, `frontend/src/components/{ErrorPanel.jsx,LanguageSwitcher.jsx,Sidebar.jsx,Header.jsx,AppShell.jsx,ThemeToggle.jsx}`, `frontend/src/index.css`, `frontend/src/i18n/translations.js`, `docs/Memory.md`
- Tests/checks run and actual results:
  - Live API checks: Vercel SPA routes (`/`, `/donor`, `/login`, `/map`, `/tracking`, `/admin`) all HTTP `200`; Render `/api/health` HTTP `200` (`status: "ok"`, `database.connected: true`, `demo_mode: true`, CORS `https://annyojak.vercel.app`); `/api/urgency/rules` HTTP `200`; `POST /api/auth/demo-login` (`DONOR`/`RECIPIENT`/`ADMIN`) HTTP `404` because Atlas is empty (unseeded).
  - Live browser audit (pre-fix): verified default Dark Mode, Leaflet `LocationPickerMap` (6/6 OSM tiles `200`), NO `ADMIN` self-registration option, FAQ toggle, Bento tabs, and `मरा` persistence; caught the bugs fixed above.
  - Post-fix local checks: `npm --prefix frontend test` PASS (**5 files, 18 passed in 7.03s**), `npm --prefix frontend run lint` PASS (**0 errors, 0 warnings**), `npm --prefix frontend run build` PASS (**2,926 modules, 0 warnings**).
- Bugs/blockers:
  - **Remaining user step (critical for demo buttons):** Run `seed\run_seed.py --reset` against Atlas URI so `DONOR` / `RECIPIENT` / `ADMIN` Demo Login succeeds instead of `404` (authenticated `/donor`, `/recipient`, `/admin` live checks depend on seeded Atlas data).
  - Non-blocking minor note: secondary Landing sub-copy (bento cards, FAQ answers, footer links) remains English under `हिं`/`मरा`; the primary nav, hero, badges, section titles, and page headers all translate.
- Decisions/assumptions:
  - Did not mutate production Atlas DB from agent side (no Atlas password stored locally).
- Remaining tasks:
  - User seeds MongoDB Atlas demo data once; optionally verify authenticated `/donor` → `/recipient` → `/admin` flow on `https://annyojak.vercel.app`.
- Next step: Run `seed\run_seed.py --reset` against Atlas URI and test 1-click Demo Login on `https://annyojak.vercel.app`.

### 2026-12-20 — Automatic one-time demo seeding inside `/api/auth/demo-login`
- Status: DONE (live-verified on Render + MongoDB Atlas + Vercel)
- Achieved:
  - Added `DEMO_AUTO_SEED` (default `true`, only active when `DEMO_MODE=true`) and `DEMO_SEED_24H` (default `false`) in `backend/app/config.py`.
  - Updated `demo_login()` in `backend/app/routes/auth.py` with thread-safe (`_AUTO_SEED_LOCK`) lazy one-time auto-seeding via `seed_database(db, demo_mode=True, reset_demo=False, demo_24h=...)` strictly when zero `is_demo: true` users exist — so a fresh empty MongoDB Atlas deployment self-initializes indexes and all demo accounts/batches on first demo login while respecting intentional admin deactivation of existing demo users.
  - Added 2 new real-MongoDB tests in `backend/tests/test_phase2_api.py` (`test_demo_login_auto_seeds_empty_db_and_respects_deactivation`, `test_demo_login_does_not_auto_seed_when_disabled`).
  - Updated `README.md` pytest badge to `45/45` and pushed commit `d310e27` to `main` (Render auto-deployed cleanly).
- Files created/modified/deleted:
  - Modified: `backend/app/config.py`, `backend/app/routes/auth.py`, `backend/tests/test_phase2_api.py`, `README.md`, `docs/Memory.md`
- Tests/checks run and actual results:
  - `backend\.venv\Scripts\python -m pytest -c backend/pytest.ini -v`: PASS — **45 passed in 47.33s, 0 warnings**.
  - Live Render (`https://annyojak-api.onrender.com/api`) & Vercel (`https://annyojak.vercel.app`) end-to-end audit (2026-12-21T00:16 IST):
    - `GET /api/health` (Origin `https://annyojak.vercel.app`): HTTP `200`, `status: "ok"`, `database.connected: true`, `demo_mode: true`, exact CORS header.
    - `POST /api/auth/demo-login` (`DONOR`, `RECIPIENT`, `ADMIN`): ALL HTTP `200` with exact CORS header (`Spice Courtyard Kitchen`, `Aasha Community Kitchen`, `AnnYojak Coordination Desk`); invalid role `SUPERADMIN` blocked (`HTTP 400`).
    - `GET /api/batches` (Donor): `4` batches (`Cooked Veg Biryani Trays` `CRITICAL(95)`, `Evening Khichdi Prep` `DRAFT`, `Paneer Gravy` & `Dal Tadka` `EXPIRED`).
    - Expiry lock (`POST /api/batches/<expired>/matches`): HTTP `409` (expected).
    - Late-night matching (`00:16 IST` on `Cooked Veg Biryani Trays`, `16.6m` left): `evaluated=12, eligible=0, excluded=12` (honest operating-hours + short-deadline filtering).
    - `GET /api/me` + `GET /api/recipients/offers` (Recipient): `150/200 meals`, `07:00–22:00`, `0` offers assigned to Aasha (seeded sandwich offer belongs to Ankur Youth Hostel Mess).
    - `GET /api/admin/summary`: `total=8, active=3, urgent=3, expired=2, delivered=2`.
    - `GET /api/map/active`: `donors=6, recipients=11, active_batches=3`, privacy check PASS (zero `email`/`phone`/`password_hash` keys).
    - `GET /api/admin/export/batches`: HTTP `200`, `1804` bytes CSV (minor harmless header quirk: `text/csv; charset=utf-8; charset=utf-8`).
    - `GET /api/ai/status`: `configured: true`, `provider: "gemini"`, `model: "gemini-3.5-flash-lite"`, both `gemini` and `groq` ready (`fallback_mode: "standby"`).
    - Vercel SPA routes (`/`, `/login`, `/login?mode=register`, `/donor`, `/recipient`, `/admin`, `/map`, `/tracking`): ALL HTTP `200`; live bundle `index-iScOpyeN.js` confirms Dark Mode default script, `Escape` dropdown fix, and Render API URL wiring.
    - Authenticated Chrome browser QA subagent hit `RESOURCE_EXHAUSTED (429)` quota; all checks above verified via live HTTP/JSON calls.
- Bugs/blockers:
  - No blocker on Demo Logins (all 3 work live!).
  - **Evaluator timing note:** Demo batches age in real time; `Dal Tadka` already expired and `Cooked Veg Biryani Trays` had `16.6m` left at `00:16 IST`. Re-seed (`seed\run_seed.py --reset`, optionally `--demo-24h` late at night) right before evaluator sessions so fresh active batches exist, and ping `/api/health` ~1 min early to wake Render Free tier.
- Decisions/assumptions:
  - Preserved `DEMO_MODE=false` as the safe `render.yaml` Blueprint default; auto-seed can never fire when `DEMO_MODE=false` (`403` returned before DB lookup).
  - Kept `DEMO_SEED_24H` default `false` so authentic operating-hours enforcement remains intact; operators can set `DEMO_SEED_24H=true` on Render if evaluators test late at night (22:00–07:00 IST).
- Remaining tasks:
  - Optional: re-seed Atlas with fresh deadlines right before evaluation; optional manual browser click-through in Chrome; optional minor cleanup of duplicated `charset=utf-8` on CSV `Content-Type` header.
- Next step: Share `https://annyojak.vercel.app` with evaluators (ping `/api/health` first and refresh seed timestamps if needed).

## 9. Required dated update template
Append after every meaningful work session:

```text
### YYYY-MM-DD — Task/milestone
- Status: DONE / IN PROGRESS / BLOCKED
- Achieved:
- Files created/modified/deleted:
- Tests/checks run and actual results:
- Bugs/blockers:
- Decisions/assumptions:
- Remaining tasks:
- Next step:
```

Keep the status table and next-task list synchronized with the change log. Preserve useful history.
