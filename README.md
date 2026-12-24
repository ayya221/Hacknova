# SmartRetail

SmartRetail is a zero-build frontend plus a Python FastAPI backend for the Domain 3 Business Solutions hackathon problem.

## Folder structure

```text
frontend/             Static HTML/CSS/JS SPA
backend/app.py        FastAPI REST API and static frontend host
backend/requirements.txt
backend/sample-sales.csv
supabase/schema.sql   PostgreSQL schema and RLS policies
supabase/seed.sql     Demo grocery data
```

## Modules

- Authentication
- Business Pulse dashboard
- Inventory, Stock Guard, and Waste Watch
- Predict Smart 7-day demand forecasting
- Customer Connect retention and churn-risk scores
- Pricing and restock smart actions

## Run locally

```powershell
cd "C:\Users\M.AYYAPPAN\OneDrive\Desktop\Hack nova"
py -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r backend/requirements.txt
copy .env.example .env
python backend/app.py
```

Open `http://localhost:8000`.

No Node package install, Rollup, Oxlint, or other native frontend build binary is required.

To run a separate static frontend:

```powershell
py -m http.server 8080 --directory frontend
```

Set the deployed API URL in browser storage:

```javascript
localStorage.setItem("SMARTRETAIL_API_URL", "https://your-api-host");
location.reload();
```

## Python API

| Endpoint | Purpose |
|---|---|
| `GET /api/health` | API and model status |
| `POST /api/sales/upload` | CSV upload and pandas preprocessing |
| `POST /api/forecast` | Moving-average/scikit-learn forecast |
| `POST /api/customers/retention` | Churn score and retention offer |
| `POST /api/recommendations` | Restock, margin, and waste actions |
| `GET /api/supabase/status` | Optional Supabase connectivity check |
| `GET /api/data` | Supabase products, customers, and sales; CSV/demo fallback |
| `POST /api/products` | Create a persisted Supabase product |
| `PATCH /api/products/{id}` | Update a persisted Supabase product |
| `DELETE /api/products/{id}` | Delete a persisted Supabase product |

Upload `backend/sample-sales.csv` from the Inventory page.

## Supabase setup

1. Create a Supabase project.
2. Run `supabase/schema.sql` in the Supabase SQL editor.
3. Create an authenticated owner and shop row, then replace `<SHOP_UUID>` in `supabase/seed.sql` and run it.
4. Copy `.env.example` to `.env` and set `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` for backend writes, and `SUPABASE_SHOP_ID` for inventory/sales persistence.
5. For browser-side Auth and product loading, open the app console once and set:

```javascript
localStorage.setItem("SMARTRETAIL_SUPABASE_URL", "https://your-project.supabase.co");
localStorage.setItem("SMARTRETAIL_SUPABASE_ANON_KEY", "your-anon-key");
location.reload();
```

Never expose the Supabase service-role key in frontend code or frontend configuration.

## Deploy

### Render backend

- Repository root: project root
- Start command: `uvicorn backend.app:app --host 0.0.0.0 --port $PORT`
- Python requirements: `backend/requirements.txt`
- Set `CORS_ORIGINS` to the frontend URL.
- Set the Supabase environment variables if backend connectivity is required.
- Render environment variables: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_SHOP_ID`, and `CORS_ORIGINS`.

### Vercel/Netlify frontend

- Static publish directory: `frontend`
- No build command is required.
- Deploy the frontend and copy the final `*.vercel.app` or `*.netlify.app` URL.
- Set `CORS_ORIGINS` on Render to the exact frontend URL plus local URLs.
- In the deployed app console, set browser configuration:

```javascript
localStorage.setItem("SMARTRETAIL_API_URL", "https://your-smartretail-api.onrender.com");
localStorage.setItem("SMARTRETAIL_SUPABASE_URL", "https://your-project.supabase.co");
localStorage.setItem("SMARTRETAIL_SUPABASE_ANON_KEY", "your-anon-key");
location.reload();
```

- Vercel: import the repository, set `Output Directory` to `frontend`, set `Build Command` blank, and deploy.
- Netlify: import the repository, set `Publish directory` to `frontend`, set `Build command` blank, and deploy.
- The Netlify and Vercel configuration files are preconfigured for this static folder.

The app displays realistic seed data and stays usable when Supabase or the Python API is offline.

## Security Checklist & Verification

Before production use:

1. Copy `.env.example` to `.env`. `.env` is ignored by Git. Never paste `SUPABASE_SERVICE_ROLE_KEY` into `frontend/`, `frontend/config.js`, Vercel/Netlify browser variables, or browser storage.
2. In Supabase Dashboard, enable email/password Auth and configure allowed redirect URLs. Run `supabase/schema.sql` once after the tables are created.
3. In Supabase Dashboard, confirm RLS is enabled for `shops`, `products`, `sales_logs`, `customers`, and `recommendations`, and test with two separate authenticated users.
4. Set FastAPI environment variables:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (Render/Railway server environment only)
   - `CORS_ORIGINS` containing exact local, Vercel, and Netlify origins
   - `DISABLE_DOCS=true`
5. On Render, set the service to bind to `$PORT` and never expose `.env` or the service-role key in build output.
6. On Vercel or Netlify, set only public static configuration with browser storage:
   - `SMARTRETAIL_API_URL`
   - `SMARTRETAIL_SUPABASE_URL`
   - `SMARTRETAIL_SUPABASE_ANON_KEY`
7. Configure Supabase Auth rate limits and SMTP in the dashboard. The FastAPI upload endpoint also limits each client to 8 uploads per minute.
8. CSV uploads are limited to 5 MB, accept `.csv`/CSV MIME types, require product/name and quantity/units/sales columns, strip spreadsheet formula prefixes, and cap rows at 5,000.
9. Protected API routes verify the Supabase access token, derive the user's shop from `auth.uid()`, and use RLS plus ownership checks. Do not send `shop_id` or `user_id` to protected routes.
10. Verify in the browser console that there are no service-role values, and verify API calls fail with 401/403/429 without a valid session or ownership.
11. ## Tech Stack
- **Frontend:** Static HTML, CSS, JavaScript (deployed on Vercel / Netlify)
- **Backend:** Python FastAPI REST API
- **Database:** Supabase (PostgreSQL + RLS policies)

## Quick Start (Local)
1. **Clone the repo**
   ```bash
   git clone [https://github.com/ayya221/Hacknova.git](https://github.com/ayya221/Hacknova.git)
   cd Hacknova
