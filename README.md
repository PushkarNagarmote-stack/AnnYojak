# AnnYojak

**Rescuing Food. Connecting Communities. Reducing Waste.**

AnnYojak is an intelligent perishable surplus food matching and redistribution platform built for **Vibe A Thon – PS 08**. It connects restaurants, food businesses, and other donors with nearby NGOs, shelters, food banks, and community kitchens using transparent urgency scoring, multi-factor recipient matching, timestamped rescue tracking, an interactive Leaflet rescue map, role-specific dashboards, and optional validated AI assistance.

> **Disclaimer:** Urgency scores and collection-feasibility estimates in AnnYojak are deterministic redistribution-priority planning indicators — **not** food-safety certification, scientifically validated predictions, or guaranteed live routing ETAs. Donors remain responsible for accurate food-handling details and safe-consumption deadlines.

## Documentation (Source of Truth)

All project specifications and live progress tracking live in `docs/`:

- [PRD.md](docs/PRD.md) — Product requirements, roles, differentiators, and MVP acceptance criteria.
- [Architecture.md](docs/Architecture.md) — Tech stack, MongoDB schema, matching formula, API contract, and security model.
- [Rules.md](docs/Rules.md) — Mandatory engineering, safety, testing, and `Memory.md` update rules.
- [Phases.md](docs/Phases.md) — Sequential development roadmap (Phases 0–15).
- [Design.md](docs/Design.md) — Visual identity, typography, screens, and component specifications.
- [DEPLOYMENT.md](docs/DEPLOYMENT.md) — MongoDB Atlas, Render (`render.yaml`), Vercel (`frontend/vercel.json`), and production WSGI guide.
- [DEMO_PITCH.md](docs/DEMO_PITCH.md) — 3-minute hackathon pitch script, late-night `--demo-24h` cue, and judge Q&A cheat-sheet.
- [Memory.md](docs/Memory.md) — Continuously updated project progress, changelog, test results, and open tasks.

## Technology Stack

- **Frontend:** React 19, Vite 6, Tailwind CSS 3.4, React Router 7, Lucide React, Leaflet + OpenStreetMap (map + interactive pin picker), Recharts, zero-dependency EN/HI/MR i18n
- **Backend:** Python 3.14, Flask 3.1 REST API (`wsgi.py` ready for Gunicorn/Waitress), PyMongo, PyJWT (`scrypt` password hashing), `flask-cors`, `python-dotenv`
- **Database:** MongoDB (`users`, `recipient_profiles`, `food_batches`, `offers`, `rescue_events` with idempotent indexes)
- **Testing:** pytest (43 unit & real-MongoDB integration tests), Vitest + React Testing Library + jsdom (18 tests), ESLint, Vite production build
- **Optional AI (Phase 8):** Gemini (`gemini-3.5-flash-lite`) with automatic failover to Groq (`openai/gpt-oss-20b`), plus deterministic fallback parser/explainer (zero extra SDK dependencies)

## Repository Structure

```text
AnnYojak/
├── frontend/                  # React + Vite + Tailwind CSS app
│   ├── vercel.json            # SPA rewrite rules & security headers for Vercel
│   └── src/
│       ├── components/        # AppShell, Sidebar, Header, MobileNav, LanguageSwitcher, StatCard, badges, dialogs, Toast
│       ├── context/           # AuthContext / useAuth, ToastContext / useToast
│       ├── i18n/              # EN / HI / MR translations, LanguageProvider, useLanguage
│       ├── pages/             # Landing, Login (Sign In + Sign Up), Donor, BatchForm, BatchDetail, Recipient, Admin, Map, Tracking, 404
│       ├── features/          # donor/, matching/, tracking/, map/ (incl. LocationPickerMap)
│       ├── services/          # api.js (centralized Bearer-authenticated REST client + CSV download)
│       ├── test/              # Vitest + React Testing Library suites (setup + 5 test files)
│       └── utils/             # constants.js, formatters.js, urgency.js
├── backend/                   # Flask REST API
│   ├── app/
│   │   ├── routes/            # health, auth (incl. register), recipients, batches, matching, offers, dashboard (incl. CSV & org controls), ai
│   │   ├── services/          # urgency_service, matching_service, ai_service
│   │   ├── models/            # constants, indexes
│   │   ├── validators/        # batch_validator
│   │   └── utils/             # auth, geo_utils, serialization, time_utils
│   ├── seed/                  # seed_data.py, run_seed.py (idempotent Pune demo dataset + --demo-24h)
│   ├── tests/                 # test_health + test_phase2..test_phase15
│   ├── pytest.ini
│   ├── requirements.txt
│   ├── run.py                 # Local dev server entry point
│   └── wsgi.py                # Production WSGI entry point (Gunicorn / Waitress)
├── docs/                      # Source-of-truth docs (PRD, Architecture, Rules, Phases, Design, DEPLOYMENT, DEMO_PITCH, Memory)
├── render.yaml                # Render Blueprint for production Flask API deployment
├── .env.example
├── .gitignore
└── README.md
```

## Local Setup

### Prerequisites

- **Node.js** 18+ and **npm** (verified with Node `v26.13.0` / npm `11.20.0`)
- **Python** 3.11+ (verified with Python `3.14.6`)
- **MongoDB** local server (e.g. `mongodb://localhost:27017/annyojak`) or a MongoDB Atlas URI

### 1. Environment Configuration

Copy `.env.example` to `.env` at the repository root (both Flask and Vite read from the root `.env` via `envDir: ".."` in `frontend/vite.config.js`):

```powershell
Copy-Item .env.example .env
```

Set a strong random `JWT_SECRET_KEY` and adjust `MONGO_URI` if needed. Never commit `.env` files, real secrets, or production credentials.

#### Optional AI Configuration (Phase 8)

To enable live LLM draft parsing and match-score summaries, add one or both keys directly to your local `.env`:

```env
GEMINI_API_KEY=your_gemini_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
GROQ_API_KEY=your_groq_key_here
GROQ_MODEL=openai/gpt-oss-20b
AI_TIMEOUT_SECONDS=12
```

- Gemini is tried first; if it fails or is unset, AnnYojak automatically fails over to Groq.
- If neither key is set or both providers fail/time out, AnnYojak gracefully falls back to a deterministic keyword/regex parser and template explanation.
- AI never alters eligibility filters, urgency scores, match rankings, or expiry locks, and zero PII (emails, phones, org names, or IDs) is sent in match-explanation prompts.

### 2. Backend Setup (Flask)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python seed\run_seed.py
python run.py
```

The API listens on `http://127.0.0.1:5000`. Verify health at `GET http://127.0.0.1:5000/api/health`.

To reset demo records (`is_demo: true`) cleanly without touching non-demo accounts (add `--demo-24h` for late-night presentations between 22:00 and 07:00 IST so active pickup-ready demo NGOs stay open `00:00–23:59` without weakening matching rules):

```powershell
cd backend
.\.venv\Scripts\python seed\run_seed.py --reset
# Optional for late-night demos:
.\.venv\Scripts\python seed\run_seed.py --reset --demo-24h
```

Run backend tests (uses isolated `annyojak_test_*` temporary databases and drops them after each test):

```powershell
cd backend
.\.venv\Scripts\pytest -v
```

### 3. Frontend Setup (React + Vite)

```powershell
cd frontend
npm install
npm run dev
```

The app runs on `http://127.0.0.1:5173`. Run frontend tests, lint, and production build:

```powershell
npm --prefix frontend test
npm --prefix frontend run lint
npm --prefix frontend run build
```

## Key Features (Phases 0–15)

- **Self-Registration (`/login?mode=register`):** New Donor businesses and Recipient NGOs can register directly (`ADMIN` self-creation is strictly blocked server-side with `403`).
- **Interactive Map Pin Picker:** Reusable lazy-loaded Leaflet pin picker (click/drag + geolocation fallback + bidirectional `lat`/`lng` sync) inside **New Surplus Batch** and **Sign Up**.
- **Admin Impact CSV Exports & Org Controls (`/admin`):** UTF-8, formula-injection-safe, privacy-filtered CSV downloads (`batches`, `recipients`, `events`) plus Activate/Deactivate toggles for both Donor and Recipient organizations.
- **Multi-Language Support (`EN` / `हिं` / `मरा`):** Zero-dependency React i18n persisted in `localStorage` (`annyojak_lang`) with accessible switcher across Landing, Login/Sign Up, Header, and mobile Sidebar.
- **Deployment Ready:** `backend/wsgi.py` (Gunicorn/Waitress), `frontend/vercel.json`, `render.yaml`, and [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Demo Accounts (Development / Hackathon Mode Only)

All seeded accounts are **fictional Pune organizations**. In development (`DEMO_MODE=true` and `VITE_DEMO_MODE=true`), use the **Quick Demo Entry** buttons on `/login` (calls `POST /api/auth/demo-login`, disabled whenever `DEMO_MODE=false` — no credentials are embedded in the frontend).

| Role | Organization (Seeded Fictional) | Email |
|---|---|---|
| Admin | AnnYojak Coordination Desk (Demo) | `admin@demo.annyojak.local` |
| Donor | Spice Courtyard Kitchen (Demo) | `donor.1.spice@demo.annyojak.local` |
| Donor | Sunrise Hearth Bakery (Demo) | `donor.2.sunrise@demo.annyojak.local` |
| Donor | Deccan Fresh Grocer (Demo) | `donor.3.deccan@demo.annyojak.local` |
| Recipient | Aasha Community Kitchen (Demo) — 150 meals | `ngo.01.aasha@demo.annyojak.local` |
| Recipient | Seva Ashray Shelter (Demo) — 80 meals | `ngo.02.seva@demo.annyojak.local` |
| Recipient | Sahyadri Food Bank (Demo) — 300 meals | `ngo.03.sahyadri@demo.annyojak.local` |
| Recipient | Karuna Night Shelter (Demo) — 40 meals, evening | `ngo.04.karuna@demo.annyojak.local` |
| Recipient | Nirmaan Roti Bank (Demo) — 60 kg | `ngo.05.nirmaan@demo.annyojak.local` |
| Recipient | Hope Grain Pantry (Demo) — 120 kg | `ngo.06.hope@demo.annyojak.local` |
| Recipient | Ankur Youth Hostel Mess (Demo) — 150 packs | `ngo.07.ankur@demo.annyojak.local` |
| Recipient | Disha Daytime Center (Demo) — pickup off, morning | `ngo.08.disha@demo.annyojak.local` |
| Recipient | Pimpri Far-Edge Outreach (Demo) — max 4 km | `ngo.09.pimpri@demo.annyojak.local` |
| Recipient | Pragati Senior Care (Demo - Inactive) | `ngo.10.pragati@demo.annyojak.local` |

For email/password sign-in on seeded accounts in local development, set `SEED_DEMO_PASSWORD` in `.env` before running `seed/run_seed.py` (or inspect `backend/seed/seed_data.py` for the local-dev-only fallback used solely when `DEMO_MODE=true`).

## Key REST API Endpoints

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `GET` | `/api/health` | Public | API & MongoDB health check (never leaks URI/secrets) |
| `GET` | `/api/urgency/rules` | Public | Transparent category windows, storage multipliers & score bands |
| `POST` | `/api/auth/login` | Public | Email/password login (`scrypt` + HS256 JWT) |
| `POST` | `/api/auth/register` | Public | Self-register `DONOR` or `RECIPIENT` (`ADMIN` blocked `403`, dup `409`) |
| `POST` | `/api/auth/demo-login` | `DEMO_MODE=true` | Dev/hackathon role quick-entry JWT |
| `GET` | `/api/me` | Auth | Authenticated profile (+ recipient profile if applicable) |
| `GET` | `/api/recipients` | Auth | Privacy-safe recipient directory (`?unit=`, `?is_active=`) |
| `GET` | `/api/recipients/:id` | Auth | Recipient detail (private fields only for self/admin) |
| `PATCH` | `/api/recipients/me/profile` | Recipient | Update capacity, unit, hours, pickup window, max distance |
| `GET` | `/api/batches` | Auth | Role-scoped list with `search`, `status`, `urgency`, `category`, `unit`, `min_quantity`, `sort` |
| `POST` | `/api/batches` | Donor / Admin | Create batch with UTC validation & urgency calculation |
| `GET` | `/api/batches/:id` | Auth (scoped) | Batch detail with auto-expiry refresh & live countdown metadata |
| `PATCH` | `/api/batches/:id` | Owner / Admin | Edit, publish, or cancel (`409` on locked/expired batches) |
| `POST` | `/api/batches/:id/matches` | Owner / Admin | Filter + rank top 3 eligible NGOs with explanations & exclusions |
| `POST` | `/api/batches/:id/offers` | Owner / Admin | Dispatch server-verified offer (blocks expired/ineligible/duplicate) |
| `GET` | `/api/batches/:id/offers` | Owner / Admin | Offer history for a batch (privacy-safe) |
| `GET` | `/api/recipients/offers` | Recipient / Admin | Incoming offer inbox sorted by urgency & deadline |
| `PATCH` | `/api/offers/:id/respond` | Recipient / Admin | `ACCEPT` (atomic capacity reserve) / `DECLINE` (reopens batch) |
| `PATCH` | `/api/offers/:id/status` | Recipient / Admin | Forward-only `ACCEPTED → COLLECTED → DELIVERED` |
| `GET` | `/api/batches/:id/timeline` | Auth (scoped) | Chronological timestamped `rescue_events` audit log |
| `GET` | `/api/map/active` | Auth | Privacy-safe donors, active NGOs & non-expired active batches |
| `GET` | `/api/admin/summary` | Admin | Live aggregates, delivered totals by unit, donor/recipient org lists & recent events |
| `GET` | `/api/admin/export/:dataset` | Admin | Formula-safe, privacy-filtered UTF-8 CSV (`batches`, `recipients`, `events`) |
| `PATCH` | `/api/admin/users/:id/status` | Admin | Activate/deactivate org account (self-deactivation blocked `409`) |
| `GET` | `/api/ai/status` | Auth | AI provider readiness & fallback status (never leaks keys) |
| `POST` | `/api/ai/parse-listing` | Donor / Admin | Optional AI/fallback note → validated draft form fields |
| `POST` | `/api/ai/explain-match` | Owner / Admin | Optional zero-PII AI/fallback summary of deterministic match |

## Hackathon Demo Flow (8 Steps)

Re-seed right before presenting (`python seed\run_seed.py --reset`) so time-relative deadlines are fresh:

1. **Create a 100-meal batch:** Sign in as **Donor Demo** (`Spice Courtyard Kitchen`), open **New Surplus Batch**, optionally test **Quick-Fill Draft from Note**, verify coordinates/deadline, and publish.
2. **Show urgency & deadline:** Open the batch detail page to highlight the deterministic `0–100` urgency badge, category window, live countdown, and planning-indicator disclaimer.
3. **Run dynamic NGO matching:** Click **Find Top Matches** to show top eligible recipients, 4-dimension score breakdown bars (`35/30/25/10`), plain-language reasons, optional AI score summary, and the collapsible exclusion list.
4. **Edit quantity/deadline & recalculate:** Click **Edit**, adjust quantity or tighten `safe_until`, save, and re-run matching to watch urgency and eligible NGOs recalculate dynamically.
5. **Dispatch & accept offer:** Click **Send Offer** to an eligible NGO, switch to **Recipient Demo** (`Aasha Community Kitchen`), open **Incoming Offers**, and click **Accept Offer** (notice available capacity decreases atomically).
6. **Progress collection & delivery:** Click **Mark Collected**, then **Mark Delivered**.
7. **Inspect Rescue Chain, Map & Admin Dashboard:** Open **Rescue Chain** (`/tracking`), **Live Rescue Map** (`/map` — privacy-safe markers, filters), and switch to **Admin Demo** (`/admin`) to show live charts, capacity table, and recent events.
8. **Show expired batch exclusion:** Open `Paneer Gravy (Past Deadline)` on the Donor Dashboard to confirm the server locks edits, matching, and new offers with `EXPIRED` / `409 Conflict`, and confirm it does not appear on `/map`.

## Assumptions & Known Limitations

- Initial matching weights (`35%` distance, `30%` capacity fit, `25%` time/collection feasibility, `10%` operating/collection availability) and urgency windows/multipliers are configurable starting assumptions, not validated scientific models or food-safety certifications.
- Quantity/capacity matching enforces exact unit compatibility (`meals`, `kg`, `packs`) rather than unverified cross-unit conversions.
- Collection feasibility uses Haversine straight-line distance with configurable average speed (`20 km/h`) and handling buffer (`20 min`) rather than live traffic/road routing.
- On minimal Windows Python venvs without IANA `tzdata`, `Asia/Kolkata` falls back cleanly to fixed `UTC+05:30`; install `tzdata` for arbitrary global IANA timezones.
- Fictional demo organizations and contact data are used exclusively. Payments, official food-safety certification, and real-world identity verification are out of scope for the MVP.
- `git` is not required to run the app (and was absent on `PATH` during setup); `.gitignore` is ready whenever Git is initialized.
