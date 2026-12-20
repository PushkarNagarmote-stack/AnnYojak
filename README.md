<div align="center">

<img src="docs/assets/readme-banner.svg" alt="AnnYojak — Rescuing Food. Connecting Communities. Reducing Waste." width="100%" />

<br />

<!-- Dynamic Repository & Stack Badges -->
<p>
  <a href="https://github.com/PushkarNagarmote-stack/AnnYojak/stargazers">
    <img src="https://img.shields.io/github/stars/PushkarNagarmote-stack/AnnYojak?style=for-the-badge&color=a8d946&labelColor=0d140a" alt="GitHub Stars" />
  </a>
  <a href="https://github.com/PushkarNagarmote-stack/AnnYojak/commits/main">
    <img src="https://img.shields.io/github/last-commit/PushkarNagarmote-stack/AnnYojak?style=for-the-badge&color=a8d946&labelColor=0d140a" alt="Last Commit" />
  </a>
  <img src="https://img.shields.io/badge/pytest-43%2F43%20passing-16a34a?style=for-the-badge&labelColor=0d140a" alt="Backend pytest 43/43 passing" />
  <img src="https://img.shields.io/badge/Vitest-18%2F18%20passing-16a34a?style=for-the-badge&labelColor=0d140a" alt="Frontend Vitest 18/18 passing" />
  <img src="https://img.shields.io/badge/i18n-EN%20%7C%20%E0%A4%B9%E0%A4%BF%E0%A4%82%20%7C%20%E0%A4%AE%E0%A4%B0%E0%A4%BE-a8d946?style=for-the-badge&labelColor=0d140a" alt="EN HI MR Multi-language" />
</p>

<p>
  <img src="https://img.shields.io/badge/React-19-20232a?style=flat-square&logo=react&logoColor=61dafb" alt="React 19" />
  <img src="https://img.shields.io/badge/Vite-6-646cff?style=flat-square&logo=vite&logoColor=white" alt="Vite 6" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-3.4-06b6d4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Flask-3.1-0d140a?style=flat-square&logo=flask&logoColor=a8d946" alt="Flask 3.1" />
  <img src="https://img.shields.io/badge/MongoDB-Indexed-47a248?style=flat-square&logo=mongodb&logoColor=white" alt="MongoDB" />
  <img src="https://img.shields.io/badge/Leaflet-OpenStreetMap-199900?style=flat-square&logo=leaflet&logoColor=white" alt="Leaflet" />
  <img src="https://img.shields.io/badge/AI_Failover-Gemini%20%E2%86%92%20Groq-4285f4?style=flat-square" alt="Optional AI Failover" />
</p>

<br />

<!-- Quick Navigation -->
<p>
  <a href="#-why-annyojak"><strong>Why AnnYojak</strong></a> •
  <a href="#-core-features"><strong>Features</strong></a> •
  <a href="#-how-it-works"><strong>Workflow</strong></a> •
  <a href="#-urgency--matching-engine"><strong>Engines</strong></a> •
  <a href="#-architecture"><strong>Architecture</strong></a> •
  <a href="#-quick-start"><strong>Quick Start</strong></a> •
  <a href="#-api-reference"><strong>API</strong></a> •
  <a href="#-hackathon-demo-flow"><strong>Demo Flow</strong></a>
</p>

</div>

---

> [!IMPORTANT]
> **Honest Engineering Disclaimer:** Urgency scores (`0–100`) and collection-feasibility estimates in **AnnYojak** are **deterministic redistribution-priority planning indicators** — **not** food-safety certification, scientifically validated ML predictions, or guaranteed live routing ETAs. Donors remain responsible for accurate food-handling details and safe-consumption deadlines. All seeded Pune organizations are **fictional demo records**.

---

## 🌱 Why AnnYojak?

Every day, edible surplus food from restaurants, bakeries, and caterers spoils — **not because shelters don't exist, but because manual coordination fails against the clock.**

Sending food to the *"closest"* shelter fails when that shelter is **full**, **closed**, **lacks pickup transport**, or **measures capacity in a different unit**.

**AnnYojak** replaces blind phone calls and messy spreadsheets with an intelligent, transparent, auditable food rescue platform built for **Vibe-A-Thon — PS 08 (Perishable Surplus Food Matching & Redistribution)**.

| ❌ Without AnnYojak | ✅ With AnnYojak |
| :--- | :--- |
| Blind calls to nearest NGO (full / closed) | **9-rule eligibility gate** filters *before* scoring |
| Guessing what expires first | **Deterministic `0–100` urgency score** + live countdown |
| Past-deadline food accidentally offered | **Server-side auto-expiry (`HTTP 409` lock)** |
| Two NGOs double-booking the same batch | **Atomic MongoDB capacity reservation** & auto-cancel |
| Zero pickup-to-delivery proof | **Timestamped rescue chain** + formula-safe CSV exports |
| English-only, desktop-only tools | **EN / हिं / मरा**, Light/Dark mode & mobile-first UI |

---

## ✨ Core Features

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>⏱️ Smart Urgency & Expiry Guard</h3>
      Deterministic <code>0–100</code> priority score computed from remaining safe time, category planning windows (<code>6h–72h</code>), and monotonic storage multipliers (<code>0.75×–1.2×</code>). Past-deadline batches lock automatically with <code>HTTP 409</code>.
    </td>
    <td width="50%" valign="top">
      <h3>🎯 Explainable Top-3 NGO Matching</h3>
      Applies <b>9 pre-scoring eligibility checks</b> first, then ranks up to <b>3</b> NGOs across Distance, Capacity Fit, Time Feasibility, and Operating Hours — showing plain-language reasons <i>and</i> why excluded orgs didn't qualify.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>🔗 Atomic Offers & Rescue Chain</h3>
      End-to-end lifecycle from <code>AVAILABLE</code> → <code>OFFERED</code> → <code>ACCEPTED</code> → <code>COLLECTED</code> → <code>DELIVERED</code>. Conditional MongoDB updates reserve capacity atomically and cancel competing offers.
    </td>
    <td width="50%" valign="top">
      <h3>🗺️ Live Map & Pin Picker</h3>
      Interactive <b>Leaflet + OpenStreetMap</b> rescue map with layer/category/urgency filters and strict contact-privacy filtering, plus a reusable click/drag <b>Location Pin Picker</b> inside batch creation and Sign Up.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>🤖 Optional Zero-PII AI Assist</h3>
      <b>Gemini (<code>gemini-3.5-flash-lite</code>)</b> → automatic failover to <b>Groq (<code>openai/gpt-oss-20b</code>)</b> → <b>deterministic fallback</b>. Assists draft parsing (never auto-submits) and score explanations with <b>zero PII transmitted</b>.
    </td>
    <td width="50%" valign="top">
      <h3>📊 Admin Analytics & CSV Exports</h3>
      Recharts status/urgency visualizations, <b>UTF-8 formula-injection-safe CSV exports</b> (<code>batches</code>, <code>recipients</code>, <code>events</code>), and Activate/Deactivate controls for Donor & NGO accounts.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>🔐 Self-Registration & RBAC</h3>
      <code>scrypt</code> password hashing + signed HS256 JWTs. New Donor businesses & NGOs can sign up directly — <code>ADMIN</code> self-creation is strictly blocked (<code>403</code>).
    </td>
    <td width="50%" valign="top">
      <h3>🌐 Multi-Language & Light/Dark UI</h3>
      Editorial monochrome + electric-lime (<code>#a8d946</code>) design system with <b>English / हिन्दी / मराठी</b> (92/92 exact key parity), responsive mobile drawer & bottom nav, and persisted Light/Dark theme.
    </td>
  </tr>
</table>

---

## 🔄 How It Works

### End-to-End Rescue Flow

```mermaid
flowchart LR
    A["🍽️ Donor Lists Batch<br/>(Pin Picker + UTC Deadline)"] --> B["⏱️ Urgency Engine<br/>(0–100 + Auto-Expiry)"]
    B --> C{"🛡️ 9-Rule Eligibility Gate<br/>(Active • Unit • Hours • Coords)"}
    C -->|Eligible| D["🎯 Top-3 Weighted Ranker<br/>(35 / 30 / 25 / 10)"]
    C -->|Ineligible| X["📋 Excluded List<br/>(With Reasons)"]
    D --> E["📨 Offer Dispatched"]
    E --> F["🔒 Atomic Accept<br/>(Reserve Capacity)"]
    F --> G["🚚 Collect → Deliver"]
    G --> H["📜 Rescue Timeline<br/>& Impact CSV"]
```

### Batch Lifecycle State Machine

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    [*] --> AVAILABLE
    DRAFT --> AVAILABLE : Publish
    AVAILABLE --> OFFERED : Send Offer
    OFFERED --> ACCEPTED : NGO Accepts (Atomic Lock)
    OFFERED --> AVAILABLE : All Offers Declined
    ACCEPTED --> COLLECTED : Mark Collected
    COLLECTED --> DELIVERED : Mark Delivered
    AVAILABLE --> CANCELLED : Donor Cancels
    DRAFT --> CANCELLED : Donor Cancels
    AVAILABLE --> EXPIRED : safe_until passed (409 lock)
    OFFERED --> EXPIRED : safe_until passed (409 lock)
    ACCEPTED --> EXPIRED : safe_until passed (409 lock)
```

---

## ⚙️ Urgency & Matching Engine

### 1. Deterministic Urgency Formula

```text
urgency_score = clamp(round(max(0, 100 × (1 − remaining_minutes / category_window)) × storage_multiplier), 0, 100)
```

| Category | Baseline Window | Storage Condition | Multiplier | Priority Band | Score |
| :--- | :---: | :--- | :---: | :--- | :---: |
| `cooked_meals` | `360 min` (6h) | `ambient` | `1.20×` | 🟢 **Low** | `0–24` |
| `dairy` | `720 min` (12h) | `hot_held` | `1.00×` | 🟡 **Medium** | `25–49` |
| `bakery` | `1440 min` (24h) | `chilled` | `0.90×` | 🟠 **High** | `50–74` |
| `produce` | `2160 min` (36h) | `frozen` | `0.75×` | 🔴 **Critical** | `75–100` |
| `packaged_dry` | `4320 min` (72h) | *Past `safe_until`* | *Locked* | ⛔ **Expired** | `HTTP 409` |

### 2. Dynamic Matching Weights *(Configurable Assumptions)*

| Dimension | Weight | Visual Distribution | Calculation |
| :--- | :---: | :--- | :--- |
| **Distance** | **35%** | `███████░░░░░░░░░░░░░` | Haversine straight-line vs. `max_collection_distance_km` |
| **Capacity Fit** | **30%** | `██████░░░░░░░░░░░░░░` | `40 + 60 × (quantity / capacity_available)` (exact unit only) |
| **Time Feasibility** | **25%** | `█████░░░░░░░░░░░░░░░` | Slack time using `20 km/h` avg speed + `20 min` buffer |
| **Availability** | **10%** | `██░░░░░░░░░░░░░░░░░░` | Remaining operating/collection window after estimated arrival |

> **Pre-Scoring Gate:** Inactive accounts, missing profiles, missing/invalid coords (never treated as `0 km`), unavailable pickup fleets, unit mismatches (`meals`/`kg`/`packs`), insufficient capacity, closed operating/collection hours (`Asia/Kolkata` incl. overnight), excess distance, and deadline-infeasible pickups are **excluded before scoring**.

---

## 🏗️ Architecture

```mermaid
flowchart TD
    subgraph Client ["Frontend — React 19 + Vite 6 + Tailwind"]
        UI["Landing • Auth • Donor • NGO • Admin • Map • Tracking"]
        I18N["EN / HI / MR Context + Light/Dark Theme"]
        MAPS["Leaflet Map + Pin Picker • Recharts"]
    end

    subgraph API ["Backend — Flask 3.1 REST API (wsgi.py)"]
        AUTH["scrypt + HS256 JWT + RBAC"]
        SVC["Urgency • 9-Rule Matcher • Atomic Offers"]
        CSV["Formula-Safe CSV Exports • Privacy Filters"]
        AI["AI Failover: Gemini → Groq → Fallback"]
    end

    subgraph DB ["MongoDB (Indexed Collections)"]
        C["users • recipient_profiles • food_batches • offers • rescue_events"]
    end

    Client -->|"Bearer JWT + REST JSON"| API
    API --> DB
```

<details>
<summary><strong>📂 Click to expand full Repository Structure</strong></summary>

```text
AnnYojak/
├── frontend/                  # React 19 + Vite 6 + Tailwind CSS 3.4 app
│   ├── vercel.json            # SPA rewrites & security headers
│   └── src/
│       ├── assets/            # Bundled halftone rolling-hills hero artwork
│       ├── components/        # AppShell, ViewportFrame, SplitCtaButton, ScrollRevealText,
│       │                      # HowItWorksTimeline, Sidebar, Header, MobileNav, LanguageSwitcher,
│       │                      # ThemeToggle, StatCard, StatusBadge, UrgencyBadge, Toast, Dialog
│       ├── context/           # AuthContext, ThemeContext, ToastContext (+ split use* hooks)
│       ├── i18n/              # EN / HI / MR translations (92/92 parity), LanguageProvider
│       ├── pages/             # Landing, Login/Sign Up, Donor, BatchForm, BatchDetail,
│       │                      # Recipient, Admin, Map, Tracking, 404
│       ├── features/          # donor/, matching/, tracking/, map/ (incl. LocationPickerMap)
│       ├── services/          # api.js (centralized Bearer-authenticated REST client + CSV)
│       ├── test/              # Vitest + React Testing Library suites (5 files, 18 tests)
│       └── utils/             # constants.js, formatters.js, urgency.js
├── backend/                   # Flask 3.1 REST API
│   ├── app/
│   │   ├── routes/            # health, auth, recipients, batches, matching, offers, dashboard, ai
│   │   ├── services/          # urgency_service, matching_service, ai_service
│   │   ├── models/            # constants, indexes
│   │   ├── validators/        # batch_validator
│   │   └── utils/             # auth, geo_utils, serialization, time_utils
│   ├── seed/                  # seed_data.py, run_seed.py (idempotent Pune demo + --demo-24h)
│   ├── tests/                 # test_health + test_phase2..test_phase15 (43 tests)
│   ├── pytest.ini
│   ├── requirements.txt
│   ├── run.py                 # Local dev server entry point
│   └── wsgi.py                # Production WSGI entry point (Gunicorn / Waitress)
├── docs/                      # PRD, Architecture, Rules, Phases, Design, DEPLOYMENT,
│                              # DEMO_PITCH, Memory.md, assets/
├── render.yaml                # Render Blueprint for production Flask API
├── PPT_README.md              # Vibe-A-Thon Round 1 6-slide PPT content guide
├── .env.example
├── .gitignore
└── README.md
```

</details>

---

## ⚡ Quick Start

### Prerequisites
- **Node.js** 18+ & **npm** *(verified with Node `v26.13.0`)*
- **Python** 3.11+ *(verified with Python `3.14.6`)*
- **MongoDB** local instance or **MongoDB Atlas** SRV URI

### 1. Clone & Configure Environment

```powershell
git clone https://github.com/PushkarNagarmote-stack/AnnYojak.git
cd AnnYojak
Copy-Item .env.example .env
```

Generate a strong `JWT_SECRET_KEY` and set `MONGO_URI` in `.env` (both Flask and Vite read from the single root `.env`!).

> **Optional AI (Phase 8):** Set `GEMINI_API_KEY` and/or `GROQ_API_KEY` in `.env` (`gemini-3.5-flash-lite` → `openai/gpt-oss-20b`). Leave blank to run purely with deterministic fallbacks — core workflows never depend on external AI keys.

### 2. Start Backend (Flask API)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python seed\run_seed.py
python run.py
```

Verify health at `http://127.0.0.1:5000/api/health`.

> **Late-night demo tip (22:00–07:00 IST):** Pass `--demo-24h` so active pickup-ready demo NGOs stay open `00:00–23:59` *without* weakening the matching engine's operating-hours rule:
> ```powershell
> python seed\run_seed.py --reset --demo-24h
> ```

### 3. Start Frontend (React + Vite)

```powershell
cd frontend
npm install
npm run dev
```

Open **`http://127.0.0.1:5173/`** and try switching **Light / Dark mode** (bottom-right toggle) and **EN / हिं / मरा** (header toggle)!

---

## ✅ Verified Quality & Testing

| Suite | Command | Result |
| :--- | :--- | :--- |
| **Backend (pytest + real MongoDB)** | `backend\.venv\Scripts\python -m pytest -c backend/pytest.ini -v` | **43 / 43 passed** *(0 warnings)* |
| **Frontend (Vitest + RTL + jsdom)** | `npm --prefix frontend test` | **18 / 18 passed** *(5 test files)* |
| **ESLint** | `npm --prefix frontend run lint` | **0 errors, 0 warnings** |
| **Production Build (Vite 6)** | `npm --prefix frontend run build` | **2,926 modules, 0 warnings** *(code-split)* |

---

## 🎬 Hackathon Demo Flow (8 Steps)

1. **Create a 100-meal batch** — Sign in as **Donor Demo**, try *Quick-Fill Draft from Note* (optional AI), adjust the **Leaflet pin picker**, and publish.
2. **Inspect urgency & countdown** — Open the batch to show the `0–100` score, category window, and planning-indicator disclaimer.
3. **Run dynamic NGO matching** — Click **Find Top Matches** to display Top-3 ranked NGOs, 4-bar breakdown, optional zero-PII AI summary, and excluded orgs.
4. **Edit & recalculate** — Change quantity or tighten `safe_until`, save, and re-run matching to watch urgency & ranking shift live.
5. **Dispatch & accept offer** — Click **Send Offer**, switch to **Recipient Demo**, and **Accept Offer** (atomic capacity decrement).
6. **Progress delivery** — Click **Mark Collected** → **Mark Delivered**.
7. **Inspect Chain, Map & Admin** — Check `/tracking`, privacy-safe `/map`, and `/admin` (Recharts charts + formula-safe CSV exports + org toggles).
8. **Verify expiry lock** — Open `Paneer Gravy (Past Deadline)` to confirm `EXPIRED` / `HTTP 409` locks across edits, matching & offers, and absence on `/map`.

---

<details>
<summary><strong>👥 Seeded Fictional Pune Demo Accounts (<code>DEMO_MODE=true</code> only)</strong></summary>

Use the **Quick Demo Entry** buttons on `/login` in dev/hackathon mode (`POST /api/auth/demo-login` — disabled whenever `DEMO_MODE=false`, zero credentials embedded in the frontend).

| Role | Organization (Fictional Demo) | Email |
| :--- | :--- | :--- |
| **Admin** | AnnYojak Coordination Desk (Demo) | `admin@demo.annyojak.local` |
| **Donor** | Spice Courtyard Kitchen (Demo) | `donor.1.spice@demo.annyojak.local` |
| **Donor** | Sunrise Hearth Bakery (Demo) | `donor.2.sunrise@demo.annyojak.local` |
| **Donor** | Deccan Fresh Grocer (Demo) | `donor.3.deccan@demo.annyojak.local` |
| **Recipient** | Aasha Community Kitchen (Demo) — `150 meals` | `ngo.01.aasha@demo.annyojak.local` |
| **Recipient** | Seva Ashray Shelter (Demo) — `80 meals` | `ngo.02.seva@demo.annyojak.local` |
| **Recipient** | Sahyadri Food Bank (Demo) — `300 meals` | `ngo.03.sahyadri@demo.annyojak.local` |
| **Recipient** | Karuna Night Shelter (Demo) — `40 meals`, evening | `ngo.04.karuna@demo.annyojak.local` |
| **Recipient** | Nirmaan Roti Bank (Demo) — `60 kg` | `ngo.05.nirmaan@demo.annyojak.local` |
| **Recipient** | Hope Grain Pantry (Demo) — `120 kg` | `ngo.06.hope@demo.annyojak.local` |
| **Recipient** | Ankur Youth Hostel Mess (Demo) — `150 packs` | `ngo.07.ankur@demo.annyojak.local` |
| **Recipient** | Disha Daytime Center (Demo) — pickup off | `ngo.08.disha@demo.annyojak.local` |
| **Recipient** | Pimpri Far-Edge Outreach (Demo) — max `4 km` | `ngo.09.pimpri@demo.annyojak.local` |
| **Recipient** | Pragati Senior Care (Demo - Inactive) | `ngo.10.pragati@demo.annyojak.local` |

</details>

<details>
<summary><strong>🔌 REST API Reference (27 Endpoints)</strong></summary>

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | API & MongoDB health check (never leaks URI/secrets) |
| `GET` | `/api/urgency/rules` | Public | Transparent category windows, storage multipliers & bands |
| `POST` | `/api/auth/login` | Public | Email/password login (`scrypt` + HS256 JWT) |
| `POST` | `/api/auth/register` | Public | Self-register `DONOR` or `RECIPIENT` (`ADMIN` blocked `403`, dup `409`) |
| `POST` | `/api/auth/demo-login` | `DEMO_MODE=true` | Dev/hackathon role quick-entry JWT |
| `GET` | `/api/me` | Auth | Authenticated profile (+ recipient profile if applicable) |
| `GET` | `/api/recipients` | Auth | Privacy-safe recipient directory (`?unit=`, `?is_active=`) |
| `GET` | `/api/recipients/:id` | Auth | Recipient detail (private fields only for self/admin) |
| `PATCH` | `/api/recipients/me/profile` | Recipient | Update capacity, unit, hours, pickup window, max distance |
| `GET` | `/api/batches` | Auth | Role-scoped list with search, status, urgency, category, unit & sort |
| `POST` | `/api/batches` | Donor / Admin | Create batch with UTC validation & urgency calculation |
| `GET` | `/api/batches/:id` | Auth (scoped) | Batch detail with auto-expiry refresh & countdown metadata |
| `PATCH` | `/api/batches/:id` | Owner / Admin | Edit, publish, or cancel (`409` on locked/expired batches) |
| `POST` | `/api/batches/:id/matches` | Owner / Admin | 9-rule gate + ranked top-3 NGOs with explanations & exclusions |
| `POST` | `/api/batches/:id/offers` | Owner / Admin | Dispatch server-verified offer (blocks expired/ineligible/dup) |
| `GET` | `/api/batches/:id/offers` | Owner / Admin | Offer history for a batch (privacy-safe) |
| `GET` | `/api/recipients/offers` | Recipient / Admin | Incoming offer inbox sorted by urgency & deadline |
| `PATCH` | `/api/offers/:id/respond` | Recipient / Admin | `ACCEPT` (atomic capacity reserve) / `DECLINE` (reopens batch) |
| `PATCH` | `/api/offers/:id/status` | Recipient / Admin | Forward-only `ACCEPTED → COLLECTED → DELIVERED` |
| `GET` | `/api/batches/:id/timeline` | Auth (scoped) | Chronological timestamped `rescue_events` audit log |
| `GET` | `/api/map/active` | Auth | Privacy-safe donors, active NGOs & non-expired active batches |
| `GET` | `/api/admin/summary` | Admin | Live aggregates, unit-separated totals, org lists & recent events |
| `GET` | `/api/admin/export/:dataset` | Admin | Formula-safe, privacy-filtered UTF-8 CSV (`batches`, `recipients`, `events`) |
| `PATCH` | `/api/admin/users/:id/status` | Admin | Activate/deactivate org account (self-deactivation blocked `409`) |
| `GET` | `/api/ai/status` | Auth | AI provider readiness & fallback status (never leaks keys) |
| `POST` | `/api/ai/parse-listing` | Donor / Admin | Optional AI/fallback note → validated draft form fields |
| `POST` | `/api/ai/explain-match` | Owner / Admin | Optional zero-PII AI/fallback summary of deterministic match |

</details>

---

## 📚 Documentation Hub

| Document | Description |
| :--- | :--- |
| [PRD.md](docs/PRD.md) | Product requirements, roles, differentiators & acceptance criteria |
| [Architecture.md](docs/Architecture.md) | System design, MongoDB schemas, formulas & security model |
| [Design.md](docs/Design.md) | UI/UX tokens, screens & reusable component specs |
| [Phases.md](docs/Phases.md) | Sequential roadmap across Phases 0–15 |
| [DEPLOYMENT.md](docs/DEPLOYMENT.md) | MongoDB Atlas, Render (`render.yaml`) & Vercel (`vercel.json`) guide |
| [DEMO_PITCH.md](docs/DEMO_PITCH.md) | 3-minute hackathon pitch script & judge Q&A cheat-sheet |
| [PPT_README.md](PPT_README.md) | Official 6-slide Vibe-A-Thon Round 1 PPT content guide |
| [Memory.md](docs/Memory.md) | Full dated engineering changelog & verified status log |

---

## 🚀 Deployment & Roadmap

Production configs are already included — see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for MongoDB Atlas + **Render** (`render.yaml`) + **Vercel** (`frontend/vercel.json`). Remember to set `DEMO_MODE=false` and `VITE_DEMO_MODE=false` in production!

**Known Limitations & Next Steps:**
- Haversine straight-line estimates today *(planned: OSRM / road-routing ETA integration)*
- Exact-unit capacity matching today *(no unverified cross-unit conversion)*
- Planned additions: volunteer courier dispatch, push/SMS notifications & multi-city partitioning

---

<div align="center">

<img src="docs/assets/readme-footer.svg" alt="AnnYojak — Turn Surplus Food Into Shared Good." width="100%" />

</div>
