# AnnYojak — Deployment Guide

This guide covers deploying **AnnYojak** with **MongoDB Atlas**, a **Python WSGI backend** (Render / Railway / Waitress), and a **React + Vite static frontend** (Vercel / Netlify).

> **Security First:** Never commit `.env` files, Atlas connection strings, JWT secrets, or Gemini/Groq API keys. Always set `DEMO_MODE=false` and `VITE_DEMO_MODE=false` on public production deployments.

---

## 1. Database — MongoDB Atlas

1. Create a MongoDB Atlas cluster (M0 Free Tier works for hackathon demos and staging).
2. Under **Database Access**, create a dedicated app user with read/write permissions only on the `annyojak` database.
3. Under **Network Access**, allow your backend host's egress IPs (or `0.0.0.0/0` temporarily for dynamic PaaS tiers while testing, then restrict when possible).
4. Copy the SRV connection string (`mongodb+srv://<user>:<password>@<cluster>.mongodb.net/annyojak?retryWrites=true&w=majority`).
5. **Indexes:** AnnYojak automatically creates idempotent MongoDB indexes when `seed/run_seed.py` runs. For a clean production database without demo data, call `ensure_indexes(db)` once from `backend/` Python shell after setting `MONGO_URI`.

---

## 2. Backend — Render Blueprint (`render.yaml`)

The repository root includes [render.yaml](../render.yaml) targeting `backend/` with Gunicorn and [wsgi.py](../backend/wsgi.py).

1. Connect the repository in **Render → Blueprints**.
2. Set the secret (`sync: false`) environment variables:
   - `MONGO_URI`: your MongoDB Atlas URI
   - `CORS_ORIGINS`: exact comma-separated frontend origins, e.g. `https://annyojak.vercel.app`
   - *(Optional)* `GEMINI_API_KEY` and/or `GROQ_API_KEY` (leave empty to use the deterministic fallback parser & explainer)
3. `render.yaml` automatically configures:
   - `FLASK_ENV=production`
   - `FLASK_DEBUG=false`
   - `DEMO_MODE=false`
   - `JWT_SECRET_KEY` (generated securely by Render)
   - Health check at `/api/health`
4. Verify after deploy: `GET https://<your-api>/api/health` returns `{"status": "ok", "database": {"connected": true}}` with zero URI or credential exposure.

### Running Production WSGI Locally

- **Windows (`waitress`):**
  ```powershell
  cd backend
  .\.venv\Scripts\pip install waitress
  .\.venv\Scripts\waitress-serve --host=127.0.0.1 --port=5000 wsgi:app
  ```
- **Linux / macOS (`gunicorn`):**
  ```bash
  cd backend
  pip install gunicorn
  gunicorn wsgi:app --bind 0.0.0.0:5000 --workers 2 --timeout 60
  ```

---

## 3. Frontend — Vercel (`frontend/vercel.json`)

The frontend includes [vercel.json](../frontend/vercel.json) with React Router SPA rewrites and security headers (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`).

1. Import the repository in **Vercel** and set **Root Directory** to `frontend`.
2. Framework Preset: **Vite** (`Build Command: npm run build`, `Output Directory: dist`).
3. Configure Environment Variables:
   - `VITE_API_BASE_URL=https://<your-render-api>.onrender.com/api`
   - `VITE_DEMO_MODE=false` (set `"true"` only for dedicated hackathon demo previews matching `DEMO_MODE=true` on the backend)
4. Deploy, then add your exact Vercel domain to `CORS_ORIGINS` on the backend and redeploy the API if needed.

---

## 4. Environment Variable Checklist

| Variable | Service | Production Value / Notes |
|---|---|---|
| `FLASK_ENV` | Backend | `production` |
| `FLASK_DEBUG` | Backend | `false` |
| `JWT_SECRET_KEY` | Backend | Random 48+ byte secret (`secrets.token_urlsafe(48)`) |
| `JWT_EXPIRES_HOURS` | Backend | `24` (or lower per security policy) |
| `MONGO_URI` | Backend | Atlas SRV URI |
| `MONGO_DB_NAME` | Backend | `annyojak` |
| `CORS_ORIGINS` | Backend | Exact HTTPS frontend origin(s), no wildcard `*` |
| `DEMO_MODE` | Backend | `false` in prod; `true` only for hackathon demos |
| `SEED_DEMO_PASSWORD` | Seed CLI | Required whenever seeding with `DEMO_MODE=false` |
| `GEMINI_API_KEY` | Backend (opt) | Leave blank for deterministic fallback |
| `GEMINI_MODEL` | Backend (opt) | `gemini-3.5-flash-lite` |
| `GROQ_API_KEY` | Backend (opt) | Leave blank or set for failover from Gemini |
| `GROQ_MODEL` | Backend (opt) | `openai/gpt-oss-20b` |
| `AI_TIMEOUT_SECONDS` | Backend (opt) | `12` |
| `MATCH_WEIGHT_*` | Backend (opt) | `0.35` / `0.30` / `0.25` / `0.10` (normalized automatically) |
| `EST_AVG_SPEED_KMH` | Backend (opt) | `20` (planning estimate, not live traffic) |
| `EST_HANDLING_BUFFER_MINUTES` | Backend (opt) | `20` |
| `VITE_API_BASE_URL` | Frontend | `https://<api-host>/api` |
| `VITE_DEMO_MODE` | Frontend | `false` in prod; matches backend `DEMO_MODE` |

---

## 5. Pre-Deployment Verification

```powershell
# 1. Backend tests (isolated annyojak_test_* DBs, dropped automatically)
backend\.venv\Scripts\python -m pytest -c backend/pytest.ini -v

# 2. Frontend automated tests, lint, and production bundle
npm --prefix frontend test
npm --prefix frontend run lint
npm --prefix frontend run build
```

## 6. Hackathon Demo Database Reset

To refresh Pune fictional demo data cleanly without touching real registered accounts (`is_demo: false`):

```powershell
cd backend
.\.venv\Scripts\python seed\run_seed.py --reset
```

For **late-night demos** (between 22:00 and 07:00 IST), pass `--demo-24h` so active pickup-ready demo NGOs stay open `00:00–23:59` without weakening the matching engine's operating-hours check (inactive orgs and pickup-unavailable orgs remain excluded):

```powershell
cd backend
.\.venv\Scripts\python seed\run_seed.py --reset --demo-24h
```
