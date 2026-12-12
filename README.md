# HaulSafe

Weather-aware truck route planning built with React, Vite, and Django. The dashboard starts with a clearly labeled sample corridor; submitting a trip uses live geocoding, routing, and forecast services.

## Source layout

```text
backend/
  core/                 Django settings and URL configuration
  routing/              Route API, external services, and risk engine
src/
  api/                  Frontend API client
  components/           Dashboard sidebar, route options, trip form, map, and forecast
  data/                 Offline demo route fixtures
  styles/               Application styles
  utils/                Risk classification and route scoring
```

## Run locally

1. Install frontend packages with `npm install`.
2. Install Python 3.10+ if needed. From the repository root, create a virtual environment with `python -m venv .venv`, then install backend packages with `.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt`.
3. In a backend terminal at the repository root, run `.\.venv\Scripts\python.exe backend\manage.py runserver 127.0.0.1:8000`.
4. In a second terminal at the repository root, run `npm run dev`.

Vite proxies `/api` requests to Django at `127.0.0.1:8000`; route planning will fail with a connection-refused error if Django is not running. Verify the backend with `http://127.0.0.1:8000/api/health/` (it should return `{"status":"ok"}`).

## Deploy

- Netlify serves the React frontend using `netlify.toml` (`npm run build`, publish `dist`).
- Render hosts Django using `render.yaml`. Create the web service from the repository’s Render Blueprint and set `DJANGO_CORS_ALLOWED_ORIGINS` to the deployed Netlify site origin.
- Set Netlify’s `VITE_API_BASE_URL` to the Render API base, including `/api` (for example, `https://your-service.onrender.com/api`), then trigger a new deploy.
- The backend uses `DJANGO_SECRET_KEY`, `DJANGO_DEBUG=false`, and Render’s `RENDER_EXTERNAL_HOSTNAME` in production. Configure `GEOCODING_USER_AGENT` with a contact address in Render before using live geocoding.

## Live data and behavior

- Nominatim geocodes origin and destination; OSRM requests up to three driving alternatives; Open-Meteo supplies hourly wind, rain, and snowfall.
- Checkpoints are sampled at 10, 25, or 50-mile spacing. Estimated arrival time is interpolated from the route duration and distance.
- Risk is calculated at each checkpoint using the thresholds in `backend/routing/risk_engine.py`. Routes are ordered by severe miles, high miles, average risk, then duration.
- The forecast slider adjusts conditions over the next 48 hours at each checkpoint. Changing trip inputs switches the dashboard back to its offline sample until routes are planned again.

The public services require no API key. Live requests need network access and remain subject to provider availability, usage policies, and forecast coverage (up to 15 days). Routing uses OSRM's standard driving profile and does not enforce truck-specific height, weight, or road restrictions.

The built-in sample is for demonstration only. Live route and weather estimates are not a guarantee of road safety; drivers should verify current advisories and restrictions.

## Checks

- Frontend: `npm run lint`, `npm run build`
- Backend: from `backend`, `python manage.py test routing`
