# AnnYojak — Mandatory Project Rules for Antigravity

## 1. Source of truth
Read all six project documents before coding. Follow Rules.md for process/safety, PRD.md for product scope, Architecture.md for technical structure, Design.md for UI, Phases.md for sequencing and Memory.md for current status. Do not silently change scope, stack or requirements. Ask before major changes.

## 2. MANDATORY Memory.md updates
**Update Memory.md after EVERY meaningful project-state change:** implementation, code change, feature update, bug fix, test, configuration change or milestone.

Record:
- What was achieved/completed.
- Files created, modified or deleted.
- What currently works.
- Tests/checks actually run and their real results.
- Remaining work, bugs and blockers.
- Decisions/assumptions/deviations.
- Next recommended task and last-updated date/time.

Use `DONE`, `IN PROGRESS`, `NOT STARTED`, `BLOCKED`. Never claim unverified work is done. Preserve useful history in a dated changelog. If work fails, record the failure and corrective next step. Before ending every session, reconcile Memory.md with the actual repository. This rule is mandatory.

## 3. Workflow
For each task: read all six docs and latest Memory.md; inspect relevant code; identify phase and acceptance criteria; implement the smallest coherent change; run relevant tests/build/lint/manual checks; fix regressions; update Memory.md; report changed files, verified behaviour, failures and remaining tasks. Do not skip phases unless explicitly asked.

## 4. Engineering standards
Use modular, readable code; keep business logic in backend services; reuse components/API clients; validate on client and server (server authoritative); avoid unnecessary dependencies; use `.env.example`; never commit secrets, tokens, real private data, build outputs or virtual environments. Use fictional demo data.

## 5. Business rules
Backend is authoritative for urgency, eligibility, matching, expiry and lifecycle. Expired batches cannot be offered or matched. Exclude recipients without sufficient compatible capacity, availability or collection feasibility. Return fewer than three matches if fewer qualify. Never fabricate data, availability, distances, scores or delivery events. Explain recommendations. Urgency is not food-safety certification. Record timestamped lifecycle events and enforce role/ownership permissions.

## 6. AI and external services
Build deterministic Level 1 functionality first. LLM integration is optional and must not block core functionality. Validate model output and provide graceful fallback for missing keys, network errors, timeouts and malformed responses. Never allow an LLM to override deterministic safety, expiry, capacity or eligibility checks. Do not send sensitive data to external AI services without approval.

## 7. UI/UX
Responsive, accessible, polished interface. Include loading, empty, success, validation and error states. No fake/inert buttons. Clearly label demo data. Keep design consistent with Design.md.

## 8. Minimum tests
Test batch validation; past deadline/expiry; urgency boundaries; Haversine distance; capacity/unit mismatch; closed/unavailable recipients; collection infeasibility; top-three and fewer-than-three results; invalid lifecycle transitions; authorization/ownership; frontend API error and empty states.

## 9. Reporting
Be factual and specific. Distinguish implemented from tested. Ask before major scope/architecture changes. Do not report untested features as working.
