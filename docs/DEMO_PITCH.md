# AnnYojak — 3-Minute Hackathon Pitch Script & Q&A Cheat-Sheet

**Event:** Vibe A Thon — PS 08: Perishable Surplus Food Matching & Redistribution  
**Tagline:** *Rescuing Food. Connecting Communities. Reducing Waste.*

> **Pre-demo checklist (2 minutes before going on stage):**
> 1. Confirm MongoDB, Flask (`http://127.0.0.1:5000`), and Vite (`http://127.0.0.1:5173`) are running.
> 2. Re-seed fresh time-relative deadlines: `python seed\run_seed.py --reset` (add `--demo-24h` if presenting between 22:00 and 07:00 IST so active pickup-ready demo NGOs stay open without disabling operating-hours filtering).
> 3. Confirm `GET /api/health` shows `ok` and `GET /api/ai/status` shows ready (or fallback ready if offline).

---

## 3-Minute Pitch Script

### 0:00–0:30 — Hook & Problem Statement
- *"Every night, restaurants, bakeries, and caterers discard edible surplus food — not because NGOs don't exist, but because manual coordination fails against the clock."*
- *"Sending food to the closest shelter fails when that shelter is full, closed, lacks pickup capacity, or uses a different unit. **AnnYojak** turns surplus food into shared good with deterministic, explainable rescue matching."*

### 0:30–1:00 — Listing, AI Quick-Fill & Urgency Indicator *(Step 1–2)*
- Open `/` → toggle language switcher (`EN` / `हिं` / `मरा`) briefly to highlight accessibility for Indian community kitchens.
- Click **Sign In → Donor Demo** (`Spice Courtyard Kitchen`).
- Open **New Surplus Batch** → show **Quick-Fill Draft from Note (Optional AI)** (*"100 meals hot veg biryani, safe for 3 hours, 62°C"*) and the interactive **Leaflet pin picker** synced bidirectionally with `lat`/`lng`.
- Publish the batch (note AI never auto-submits — backend validates every field and stores UTC timestamps).
- Open batch detail → highlight the **0–100 deterministic urgency badge**, live countdown, and explicit planning-indicator disclaimer (*not* food-safety certification).

### 1:00–1:45 — Dynamic Matching & Recalculation *(Step 3–4)*
- Click **Find Top Matches**.
- Show the top eligible NGOs (up to 3; fewer if fewer qualify), **4-dimension score breakdown bars** (`35%` distance, `30%` capacity fit, `25%` time feasibility, `10%` availability), plain-language reasons, optional **zero-PII AI explanation**, and collapsible **excluded organizations list** (proving inactive, wrong-unit, closed, out-of-range, and no-pickup orgs are filtered *before* scoring).
- Edit the batch (`100 → 60 meals`, tighten deadline to `+90 min`) and re-run matching to show urgency escalation and eligible NGO reranking live.

### 1:45–2:20 — Offer Dispatch, Atomic Acceptance & Rescue Chain *(Step 5–6)*
- Click **Send Offer** to `#1 Aasha Community Kitchen`.
- Switch to **Recipient Demo** → **Incoming Offers** → click **Accept Offer** (point out atomic capacity reservation decreasing available capacity immediately and locking out competing open offers).
- Click **Mark Collected** → **Mark Delivered**.

### 2:20–2:50 — Rescue Chain, Map, Admin & Expiry Guard *(Step 7–8)*
- Open **Rescue Chain** (`/tracking`) showing timestamped `Donor → AnnYojak → NGO → Recipient` events distinguishing *Confirmed* vs *Planned*.
- Open **Live Rescue Map** (`/map`) — Leaflet + OSM markers with layer/category/urgency filters and **zero private phone/email exposure**.
- Switch to **Admin Demo** (`/admin`) — Recharts status/urgency charts, **formula-safe CSV exports**, and **Activate/Deactivate** organization controls.
- Quickly open `Paneer Gravy (Past Deadline)` on Donor Dashboard to prove the server enforces `EXPIRED` / `409 Conflict` across edits, matching, and new offers — and excludes it from `/map`.

### 2:50–3:00 — Close & Impact
- *"Deterministic backend rules first, optional failover AI with zero PII second, backed by 41+ real-MongoDB pytest tests and 18 Vitest frontend tests. AnnYojak rescues food before its window closes."*

---

## Judge Q&A Cheat-Sheet

| Judge Question | Grounded Answer |
|---|---|
| **"Is your urgency score AI or certified food safety?"** | Neither — it's a transparent, deterministic `0–100` redistribution-priority planning indicator using configurable category windows and storage multipliers. We explicitly disclaim that it is *not* food-safety certification; donors stay responsible for safe-consumption deadlines. |
| **"How do you stop black-box AI hallucinations?"** | Matching, eligibility, expiry, and state transitions are 100% deterministic Python. Gemini (`gemini-3.5-flash-lite`) → Groq (`openai/gpt-oss-20b`) only assists draft pre-fill (strictly enum-validated, never auto-submitted) and match explanations (**zero PII** sent — only numeric metrics and categories), with automatic deterministic fallback if keys fail or time out. |
| **"What if two NGOs accept the same offer simultaneously?"** | Acceptance uses conditional MongoDB updates guarding `capacity_available >= quantity` and exact unit compatibility, atomically locking the batch, cancelling competing open offers, and rolling back on race conditions. |
| **"Why don't you convert kg to meals automatically?"** | Unverified cross-unit conversions risk over-committing shelter capacity. AnnYojak enforces strict exact-unit compatibility (`meals`, `kg`, `packs`) and keeps Admin delivered totals separated by unit. |
| **"How do you handle privacy and security?"** | Passwords are hashed with `scrypt`, sessions use signed HS256 JWTs, self-registration strictly forbids `ADMIN` creation (`403`), `/api/map/active` and CSV exports strip emails/phones/hashes, CSVs neutralize formula-injection prefixes (`= + - @ \t \r`), and demo login is env-gated off in production. |
| **"Why straight-line Haversine instead of Google Maps traffic?"** | Zero API lock-in or quota risk for NGOs; we apply a configurable urban speed (`20 km/h`) + `20 min` handling buffer and explicitly label distances/pickup windows as planning estimates rather than live routing ETAs. |
| **"Why did matching return 0 eligible NGOs late at night?"** | Our operating-hours filter runs strictly against real IST time (`Asia/Kolkata`). Demo NGOs close by `22:00–23:30 IST`. For late-night demos, we provide an opt-in `seed/run_seed.py --demo-24h` flag rather than weakening the production matching rule. |
