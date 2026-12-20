# AnnYojak — Product Requirements Document

**Problem statement:** Vibe A Thon PS 08 — Perishable Surplus Food Matching & Redistribution  
**Product:** Responsive web application / hackathon MVP  
**Tagline:** Rescuing Food. Connecting Communities. Reducing Waste.

## 1. Vision
AnnYojak connects restaurants, food businesses and other donors with NGOs, shelters, food banks and community kitchens. It helps donors publish surplus food, prioritizes batches by their remaining safe-consumption window, recommends suitable recipients and tracks donations through delivery.

## 2. Problem
Edible surplus food is wasted when donors cannot quickly identify a suitable recipient. The nearest organization may be closed, lack capacity or be unable to collect before the safe-consumption deadline. Matching must consider more than distance.

## 3. User roles
- **Donor:** Creates and manages surplus food batches.
- **Recipient organization:** NGO, shelter, food bank or community kitchen; maintains capacity and operating/collection availability; accepts or declines offers.
- **Admin/coordinator:** Oversees users, listings, matching activity, status and demo reports.

## 4. Core journeys
### Donor
Sign in → create a batch with food category, quantity, preparation time, storage conditions, deadline and pickup location → review urgency → view top recipient matches → send an offer → track acceptance, collection and delivery.

### Recipient
Sign in → maintain organization profile, location, capacity, operating hours and collection availability → review suitable offers → accept or decline → update collection/delivery status.

### Admin
Review active, urgent, expired and completed batches; manage demo users/data; inspect matching explanations and rescue-chain events.

## 5. Functional requirements
- **FR-01 Profiles:** Store role, organization, contact details, location and account status. Recipient profiles include available capacity, compatible units, operating hours and collection availability.
- **FR-02 Batch listing:** Capture food name/category, quantity/unit, preparation timestamp, storage condition/temperature (optional), safe-consumption deadline, pickup location, notes and optional image. Validate required fields, positive quantity and timestamp ordering.
- **FR-03 Urgency:** Calculate a transparent 0–100 redistribution urgency score from time remaining and configurable category/storage planning rules. Display Low/Medium/High/Critical and remaining time. This score is not food-safety certification.
- **FR-04 Matching:** Evaluate at least 6–10 seeded recipient organizations. Filter inactive, closed/unavailable, insufficient-capacity, incompatible-unit, too-distant or collection-infeasible recipients. Rank eligible recipients using distance, capacity fit, remaining time/collection feasibility and operating/collection availability. Return up to three; return fewer if fewer qualify.
- **FR-05 Explainability:** Show overall match score, component scores and plain-language reasons for each recommended recipient. Explain exclusions where useful.
- **FR-06 Lifecycle:** Support DRAFT → AVAILABLE → OFFERED → ACCEPTED → COLLECTED → DELIVERED, plus DECLINED, CANCELLED and EXPIRED where applicable. Enforce valid transitions and timestamped actor/event history.
- **FR-07 Expiry:** Re-check expiry on backend reads and actions. Expired batches cannot receive new offers and must not appear as eligible matches.
- **FR-08 Dashboard/map:** Role-specific dashboards and a map of relevant donor, recipient and active-batch locations. Protect private contact information.
- **FR-09 Filters:** Filter by category, urgency, status, distance and quantity where relevant.
- **FR-10 Demo data:** Seed fictional donors, batches and 6–10 recipients with varied locations, capacity, hours and collection availability. Clearly label demo metrics/data.

## 6. Differentiators
1. Smart Food Rescue Prediction: deterministic urgency and collection-feasibility indicators; do not claim trained ML without real evaluated data.
2. Dynamic NGO Matching: rerank when batch or recipient availability/capacity changes.
3. Food Rescue Chain: timestamped journey from donor through AnnYojak and recipient organization to delivery.
4. Live Rescue Map: visualize donors, recipients and active batches.

## 7. Non-functional requirements
Responsive, accessible UI; server-side validation and authorization; UTC storage with local-time display; useful loading/empty/error states; deterministic and testable business logic; secure secret handling; no false food-safety assurances.

## 8. MVP acceptance criteria
A donor can create a batch; urgency recalculates; at least six seeded recipients are evaluated; matching filters and ranks using all four dimensions; up to three eligible results show explanations; expired batches are excluded; recipient can accept/decline; lifecycle and rescue timeline work; map and dashboards use real backend/demo data; README documents setup, demo accounts, assumptions and limitations.

## 9. Out of scope
Payments, guaranteed live dispatch/ETAs, official food-safety certification, production identity verification and ML trained on real outcomes.
