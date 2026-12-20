# AnnYojak — System Architecture

## 1. Overview
`React Web App → Flask REST API → Service Layer → MongoDB`

Backend is authoritative for validation, urgency, matching, expiry and lifecycle transitions. Frontend presents data and captures input; it must not be the source of truth for business rules.

## 2. Stack
- Frontend: React + Vite, Tailwind CSS, React Router.
- Backend: Python Flask REST API.
- Database: MongoDB (PyMongo or MongoEngine).
- Maps: Leaflet + OpenStreetMap.
- Optional charts: Recharts or Chart.js.
- Tests: pytest; Vitest/React Testing Library as appropriate.
- Optional AI: Gemini or Groq, only after deterministic core functionality works.

## 3. Modules
**Frontend:** authentication/demo role entry, donor dashboard, batch form/detail, urgency panel, matching scorecards, recipient dashboard, offer actions, rescue timeline, map, admin dashboard.

**Backend:** auth, users/profiles, batches, urgency, matching, offers/lifecycle, tracking/events, admin summaries, validation/configuration/time utilities.

## 4. Suggested repository
```text
anny ojak/  (repository folder may use `anny ojak` without a space: `annyojak/`)
├── frontend/
│   ├── src/components/
│   ├── src/pages/
│   ├── src/features/{donor,recipient,matching,tracking,map}/
│   ├── src/services/
│   └── src/utils/
├── backend/
│   ├── app/{routes,services,models,validators,utils}/
│   ├── tests/
│   ├── seed/
│   └── requirements.txt
├── docs/
├── .env.example
├── .gitignore
└── README.md
```

## 5. MongoDB collections
- **users:** role (`DONOR|RECIPIENT|ADMIN`), name, organization_name, email, password_hash, private phone, location `{address_label,lat,lng}`, is_active, timestamps.
- **recipient_profiles:** user_id, capacity_total, capacity_available, capacity_unit, operating_hours, collection_available/window, max_collection_distance_km, updated_at.
- **food_batches:** donor_id, food_name, category, quantity/unit, prepared_at, safe_until, storage_condition, optional storage_temperature_c, pickup_location, optional image_url, status, urgency_score/level/calculated_at, timestamps.
- **offers:** batch_id, recipient_id, match_score, score_breakdown, status, offered_at, responded_at, decline_reason.
- **rescue_events:** batch_id, optional offer_id, event_type, actor_id, notes, occurred_at.

Index status, deadlines, donor/recipient IDs and geospatial fields where appropriate.

## 6. Matching algorithm
Filter candidates before scoring. Exclude inactive recipients, incompatible units, insufficient capacity, closed/unavailable recipients, excessive distance and recipients for whom collection cannot occur before `safe_until`.

Calculate distance with Haversine from validated coordinates. Missing coordinates are a data-quality issue, not zero distance.

Initial configurable weights:
- Distance proximity: 35%
- Capacity fit: 30%
- Time/collection feasibility: 25%
- Operating/collection availability: 10%

`score = 0.35*distance + 0.30*capacity + 0.25*time + 0.10*availability`

Normalize components to 0–100. These are initial assumptions, not validated weights. Return up to three eligible recipients with breakdown and rationale; never fabricate matches.

## 7. Urgency and expiry
Example deterministic planning indicator:
`remaining_minutes = safe_until - now`
`urgency_score = clamp(100 * (1 - remaining_minutes / planning_window_minutes), 0, 100)`

Use configurable category/storage planning windows and score bands (e.g. 0–24 Low, 25–49 Medium, 50–74 High, 75–100 Critical). Past-deadline batches are EXPIRED and excluded. This is a redistribution-priority indicator, not a food-safety determination. Donor-provided data and reviewed handling rules remain essential.

## 8. API outline
- `POST /api/auth/login`
- `GET /api/me`
- `GET /api/batches`
- `POST /api/batches`
- `GET /api/batches/:id`
- `PATCH /api/batches/:id`
- `POST /api/batches/:id/matches`
- `POST /api/batches/:id/offers`
- `GET /api/recipients/offers`
- `PATCH /api/offers/:id/respond`
- `PATCH /api/offers/:id/status`
- `GET /api/batches/:id/timeline`
- `GET /api/map/active`
- `GET /api/admin/summary`

Validate role, ownership, payload and lifecycle transition on every state-changing endpoint. Use consistent error responses.

## 9. Security and reliability
Hash passwords; keep secrets in environment variables; validate inputs; enforce role/ownership checks; re-check expiry server-side; prevent invalid/duplicate transitions; avoid exposing private contact details; never log credentials or tokens.

## 10. Optional AI
LLM may parse a natural-language listing into a draft or explain a deterministic score. Validate outputs. It must not invent recipients, capacity, availability, safety decisions or delivery confirmation, and must never override deterministic eligibility/expiry rules.
