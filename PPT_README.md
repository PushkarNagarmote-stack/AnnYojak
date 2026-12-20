# AnnYojak — Vibe-A-Thon Round 1 Official 6-Slide PPT Guide

> **Tailored strictly to the official Sipna College of Engineering & Technology, Amravati — VIBE-A-THON (Round 1, 2026) PPT Template.**
>
> **Mandatory Template Rules (from Slide 7):**
> 1. **Maximum 6 slides total** (including the Title Slide).
> 2. **Avoid paragraphs** — use short bullets, diagrams, flowcharts, and screenshots only.
> 3. Keep every explanation **precise and easy to understand**.
> 4. Highlight what makes **AnnYojak** **unique and novel**.
> 5. **Do NOT change the official pointer headings** on the template — paste only the content beneath each heading.
> 6. **DELETE Slide 7 ("IMPORTANT INSTRUCTIONS") before submitting** (deadline on template: **20 December 2026** | `sipnacoders.club`).

---

## Slide 1 — Title Slide (`IDEA SUBMISSION | ROUND 1 | 2026`)

Fill the 4 fields on the white rounded card:

| Template Field | Exact Value to Enter |
|---|---|
| **Problem Statement Title** | `PS 08: Perishable Surplus Food Matching & Redistribution` *(AnnYojak)* |
| **PS Domain** | `[Verify & enter the exact official domain label from the Vibe-A-Thon PS booklet]` |
| **Team Name** | `[Enter your Team Name]` |
| **Team Leader Name (with Contact Number)** | `[Enter Leader Name] (+91-XXXXXXXXXX)` |

---

## Slide 2 — `IDEA TITLE` *(Replace "IDEA TITLE" at top with: **AnnYojak — Smart Perishable Surplus Food Rescue**)*

*(Keep all 4 official pointers exactly as written; paste short bullets beneath each.)*

### • Proposed Solution (Describe your Idea / Solution / Prototype)
- **AnnYojak** — *Rescuing Food. Connecting Communities. Reducing Waste.*
- Full-stack platform matching **restaurants & food donors** with **eligible NGOs, shelters & food banks** before surplus spoils.
- **Working prototype ready:** React + Flask + MongoDB + Leaflet map + optional AI assist.

### • Detailed explanation of the proposed solution
- **Workflow:** `List Surplus → Urgency Score → Top-3 NGO Match → Atomic Offer → Collect & Deliver → Audit Timeline`
- **Urgency Engine (0–100):** Deterministic score using remaining safe time, category window (`6h–72h`), and storage multiplier (`0.75×–1.2×`).
- **Dynamic Matching:** Filters **9 eligibility rules** first, then ranks up to **3** NGOs (`35%` distance · `30%` capacity · `25%` time · `10%` hours).
- **3 Role Workspaces + Map:** Donor, Recipient NGO, and Admin dashboards + privacy-safe live Leaflet map + **EN / हिं / मरा** UI.

### • How it addresses the problem
- Stops blind calls to **full, closed, wrong-unit, or pickup-unavailable** NGOs.
- Auto-expires past-deadline food (**HTTP 409 lock** across edits, matching & offers).
- Eliminates double-booking via **atomic capacity reservation** and competing-offer cancellation.
- Replaces unverified spreadsheets with a **timestamped rescue chain** & formula-safe CSV exports.

### • Innovation and uniqueness of the solution
- **Filter-before-score transparency:** Shows *why* top NGOs ranked #1–3 **and** *why* others were excluded (fewer than 3 if fewer qualify).
- **Deterministic core + Zero-PII AI:** Gemini → Groq failover assists draft parsing & score summaries with **no personal data sent**, never overriding safety/expiry rules.
- **Honest engineering:** Urgency & Haversine estimates are explicitly labeled as **planning indicators** (not food-safety certification or fake ETAs).

---

## Slide 3 — `TECHNICAL APPROACH` *(3 / 6)*

*(Keep both official pointers exactly as written.)*

### • Technologies to be used (e.g. programming languages, frameworks, hardware)
- **Frontend:** React 19 · Vite 6 · Tailwind CSS 3.4 · React Router 7 · Recharts · Leaflet + OpenStreetMap · Zero-dependency **EN/HI/MR** i18n
- **Backend:** Python 3.14 · Flask 3.1 REST API · PyMongo · PyJWT · `scrypt` password hashing · Gunicorn/Waitress (`wsgi.py`)
- **Database:** MongoDB (5 indexed collections: `users`, `recipient_profiles`, `food_batches`, `offers`, `rescue_events`)
- **Optional AI (Failover):** Gemini (`gemini-3.5-flash-lite`) → Groq (`openai/gpt-oss-20b`) → Deterministic fallback *(zero extra SDKs)*
- **Testing & Deploy:** pytest (43 tests) · Vitest + RTL (18 tests) · Render (`render.yaml`) · Vercel (`vercel.json`) · MongoDB Atlas
- **Hardware:** None required (runs on any standard web browser / mobile device)

### • Methodology and process for implementation (Flow Charts / Images / working prototype)

**Compact Architecture Diagram (draw as boxes + arrows on the slide):**

```text
[ Donor / NGO / Admin UI ]  ──REST + JWT──▶  [ Flask API ]  ──▶  [ MongoDB ]
 (React + Leaflet + i18n)                    ├─ Urgency & Expiry Guard (409)
                                             ├─ 9-Rule Filter + Top-3 Matcher
                                             ├─ Atomic Offers & Rescue Events
                                             └─ Optional AI (Zero-PII + Fallback)
```

**Recommended Working Prototype Visuals (drop 2–3 small screenshots side-by-side):**
1. Landing Page (`/`) — Hero + halftone hills + `EN / हिं / मरा` switcher
2. Donor Batch Form (`/donor/batches/new`) — AI Quick-Fill + Leaflet Pin Picker + Urgency Preview
3. Batch Detail (`/donor/batches/:id`) — Top-3 Match Cards + 4-bar breakdown + Excluded NGOs

**4-Step Build Flow:** `Auth & RBAC` → `Batch + Urgency/Expiry` → `Matching + Atomic Offers` → `Map, Admin CSV, i18n & Tests`

---

## Slide 4 — `FEASIBILITY AND VIABILITY` *(4 / 6)*

*(Keep all 3 official pointers exactly as written.)*

### • Analysis of the feasibility of the idea
- **Technically proven & built:** All MVP + expansion features (Phases 0–15) are implemented and verified today.
- **Automated verification:** **43/43** backend pytest tests (real MongoDB) + **18/18** frontend Vitest tests + clean lint & code-split build.
- **Zero-cost hackathon stack:** OpenStreetMap + Leaflet (no paid map quota), MongoDB Atlas free tier, Vercel + Render deploy configs ready.
- **No hardware barrier:** Works on existing donor/NGO smartphones and laptops in **English, Hindi, or Marathi**.

### • Potential challenges and risks
- **Food-safety liability:** Incorrect preparation/deadline data entered by donors.
- **Late-night / closed NGOs & capacity races:** Two NGOs accepting the same batch simultaneously or food expiring before pickup.
- **Distance & unit mismatch:** Straight-line estimates vs. real traffic; mixing `kg` and `meals`.
- **AI outages / privacy leaks:** LLM downtime, hallucinated values, or exposing contact data.

### • Strategies for overcoming these challenges
- **Clear safety boundary:** Explicit non-certification disclaimers + donor confirmation; server auto-expires batches (**HTTP 409 lock**).
- **Concurrency & exact-unit guards:** Conditional MongoDB `$inc` capacity lock + competing-offer auto-cancel; strict `meals` / `kg` / `packs` matching.
- **Zero-PII AI guardrails:** Strict enum sanitization, never auto-submits forms, automatic **Gemini → Groq → deterministic fallback**.
- **Privacy & security:** `scrypt` + JWT, no `ADMIN` self-signup (`403`), zero phone/email on map or CSV exports, formula-injection-safe CSVs.

---

## Slide 5 — `IMPACT AND BENEFITS` *(5 / 6)*

*(Keep both official pointers exactly as written.)*

### • Potential impact on the target audience
- **Restaurants, Bakeries & Caterers (Donors):** List surplus in under a minute with AI draft assist, map pin picker & live urgency visibility.
- **NGOs, Shelters & Food Banks (Recipients):** Receive only **eligible, right-unit, open-window** offers sorted by urgency — zero wasted pickup trips.
- **Volunteers & Coordinators (Admins):** Track `Donor → AnnYojak → NGO → Recipient` timelines, live map, and formula-safe impact CSVs.
- **Underserved Communities:** Faster redistribution of edible surplus meals to local kitchens before safe-consumption windows close.
- **Local Accessibility:** **EN / हिं / मरा** interface makes workflows approachable for Indian community-kitchen staff.

### • Benefits of the solution (social, economic, environmental, etc.)

*(Present as 3 crisp icon cards in a horizontal row — avoid long sentences.)*

| Social | Economic | Environmental |
|---|---|---|
| • Connects surplus food directly to local shelters & kitchens<br>• Accessible EN / HI / MR UI for community staff<br>• Transparent, auditable rescue chain | • Cuts wasted pickup fuel & volunteer time<br>• Zero paid map/AI lock-in (open-source core)<br>• Gives businesses structured surplus tracking | • Diverts edible perishable food away from landfills<br>• Prioritizes high-urgency batches first<br>• Reduces avoidable disposal footprint |

*(Footnote: Seeded Pune dataset uses fictional demo organizations; no unverified impact numbers claimed.)*

---

## Slide 6 — `RESEARCH AND REFERENCES` *(6 / 6)*

*(Keep the exact pointer heading and paste verified links cleanly.)*

### • Details / Links of the reference and research work

**Global & Indian Food Rescue Context**
- **UNEP Food Waste Index Report 2024:** https://wedocs.unep.org/20.500.11822/45230 *(UN Digital Library: https://digitallibrary.un.org/record/4042857)*
- **FSSAI — Save Food, Share Food, Share Joy (Indian Food Sharing Alliance):** https://sharefood.eatrightindia.gov.in
- **FAO Technical Platform on Food Loss & Waste:** https://www.fao.org/platform-food-loss-waste *(Database: https://www.fao.org/platform-food-loss-waste/flw-data/en/)*

**Core Technologies & Open Standards**
- **React:** https://react.dev | **Vite:** https://vite.dev | **Tailwind CSS:** https://tailwindcss.com
- **Flask:** https://flask.palletsprojects.com | **MongoDB:** https://www.mongodb.com/docs/
- **Leaflet:** https://leafletjs.com | **OpenStreetMap:** https://www.openstreetmap.org
- **Project Repo / Live Demo:** `[Paste your GitHub repo link and deployed URL here]`

---

## Final Pre-Submission Checklist (Do Before Exporting PDF/PPTX)

- [ ] **Total slides = 6** *(Slide 7 "IMPORTANT INSTRUCTIONS" deleted!)*
- [ ] Official Vibe-A-Thon template background & all original pointer headings kept **unchanged**
- [ ] Slide 1 filled with exact **PS Domain**, **Team Name**, and **Team Leader Name + Contact Number**
- [ ] Slide 2 top title replaced with **AnnYojak**
- [ ] Zero paragraphs — crisp bullets + 1 architecture diagram + 2–3 prototype screenshots
- [ ] Slide 6 has your **GitHub repo / demo link** filled in (if submitted)
- [ ] No mention of any legacy/alternate project name anywhere (only **AnnYojak**)
- [ ] Export check: readable font sizes, clean alignment, no overlapping text, no secret keys visible in screenshots (never screenshot `.env`!)

---

## Optional Copy-Paste Prompt (to Auto-Polish Text in Canva / PowerPoint Copilot)

```text
Fill this exact 6-slide Vibe-A-Thon Round 1 PPT template for our project **AnnYojak** (PS 08: Perishable Surplus Food Matching & Redistribution) using the exact bullet points, diagrams, and links from `PPT_README.md`.

Strict constraints:
- Keep total slides at exactly 6 (delete Slide 7 Important Instructions).
- Keep the exact template design and ALL original pointer headings verbatim — do not rename or delete any pointer.
- Use short, punchy bullet points (no paragraphs), clean spacing, and leave dedicated boxes for our 3 live prototype screenshots on Slide 3.
- Do not invent fake metrics, customer quotes, or unverified food-safety claims. Always write "AnnYojak".
- Note clearly that urgency scores & Haversine distances are planning indicators/estimates, not food-safety certification or live routing ETAs.
```
