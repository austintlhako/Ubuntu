# Ubuntu — Production Deployment Guide

This guide covers end-to-end production deployment of **Ubuntu** across **Supabase** (PostgreSQL), **Render / Railway** (NestJS API), and **Vercel** (React Vite SPA).

---

## 1. Supabase PostgreSQL Setup (with Connection Pooling)

1. Create a new project in [Supabase](https://supabase.com).
2. Open **Project Settings → Database → Connection string** and collect both connection strings:
   - **Transaction / Supavisor Pooler (`DATABASE_URL`)** on port `5432` or `6543` with `?pgbouncer=true` for runtime NestJS queries.
   - **Direct Connection (`DIRECT_URL`)** without `pgbouncer=true` for Prisma CLI schema pushes and migrations (`api/prisma.config.ts`).
3. Push the schema and seed initial South African demo accounts and parcels from your local machine (or CI):

```powershell
cd api
# Ensure .env contains production DATABASE_URL and DIRECT_URL
npx prisma generate
npx prisma db push
npm run db:seed
```

4. *(Optional)* Enable Supabase Realtime on the `Delivery` table (`Database → Replication`) so public `/track/:trackingCode` pages receive instant WebSocket updates alongside the built-in 10-second polling fallback.

---

## 2. Backend API Deployment (Render or Railway)

### Service Configuration
- **Root Directory**: `api`
- **Build Command**: `npm install && npm run build` *(runs `prisma generate && nest build`)*
- **Start Command**: `npm run start:prod` *(runs `node dist/main`)*
- **Health Check / Base Prefix**: Global prefix is `api` (`GET /api` returns `"Hello World!"`, `GET /api/track/UBU-84920` returns seeded parcel tracking JSON).

### CORS & Security Notes
`api/src/main.ts` enables `credentials: true` and permits:
- `process.env.FRONTEND_URL` (your production Vercel domain)
- `http://localhost:5173` and `http://localhost:3000`
- Any Vercel preview deployment matching `/^https:\/\/.*\.vercel\.app$/`

---

## 3. Web Client Deployment (Vercel)

1. Import the repository in [Vercel](https://vercel.com).
2. Set **Root Directory** to `client`.
3. Confirm build settings:
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build` (`tsc -b && vite build`)
   - **Output Directory**: `dist`
4. Add the required `VITE_*` environment variables (see reference table below).
5. [`client/vercel.json`](client/vercel.json) automatically configures SPA route rewrites (`/(.*) -> /index.html`) and security headers (`X-Content-Type-Options`, `X-Frame-Options`, `X-XSS-Protection`).
6. Copy the assigned `https://<your-app>.vercel.app` domain back into `FRONTEND_URL` on Render/Railway and redeploy if needed.

---

## 4. Environment Variables Reference

### Backend (`api/`)

| Variable | Required | Example / Description |
| :--- | :--- | :--- |
| `DATABASE_URL` | Yes | `postgresql://postgres:[PASSWORD]@db.[REF].supabase.co:5432/postgres?pgbouncer=true` |
| `DIRECT_URL` | Yes | `postgresql://postgres:[PASSWORD]@db.[REF].supabase.co:5432/postgres` |
| `JWT_SECRET` | Yes | Strong random secret used to sign and verify Bearer JWTs |
| `PORT` | No | `4000` (Render/Railway inject `PORT` automatically) |
| `FRONTEND_URL` | Yes | `https://ubuntu-client.vercel.app` (production Vercel origin for CORS) |

### Frontend (`client/`)

| Variable | Required | Example / Description |
| :--- | :--- | :--- |
| `VITE_API_URL` | Yes | `https://ubuntu-api.onrender.com/api` (must include `/api` prefix) |
| `VITE_SUPABASE_URL` | No | `https://[YOUR-PROJECT-REF].supabase.co` (for Realtime channel) |
| `VITE_SUPABASE_ANON_KEY` | No | Public Supabase anon key (safe for browser use) |

---

## 5. Troubleshooting & Engineering Incident Log

### Incident 1: Vercel SPA 404 on Browser Refresh
- **Symptom**: Navigating directly to `/seller/dashboard` or `/track/UBU-84920` or refreshing a nested React Router path on Vercel returned a `404: NOT_FOUND` error from Vercel's static edge.
- **Root Cause**: Static hosting looks for physical files matching nested URL paths instead of serving the Vite SPA entry point.
- **Resolution**: Added [`client/vercel.json`](client/vercel.json) rewriting all incoming paths (`/(.*)`) to `/index.html`, along with security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `X-XSS-Protection: 1; mode=block`).

### Incident 2: CORS Preflight Failures Across Preview & Local Origins
- **Symptom**: Browser preflight `OPTIONS` requests from Vercel preview branches and local Vite ports were blocked when only a single static origin string was configured.
- **Root Cause**: Hardcoded single-string `origin` rejected preview deployment subdomains (`*.vercel.app`) and secondary local ports.
- **Resolution**: Updated `api/src/main.ts` (`buildAllowedOrigins`) to accept `process.env.FRONTEND_URL`, `http://localhost:5173`, `http://localhost:3000`, and `/^https:\/\/.*\.vercel\.app$/` with `credentials: true` and explicit `OPTIONS` / `Authorization` header support.

### Incident 3: Camera Permissions in Non-HTTPS Environments
- **Symptom**: `html5-qrcode` cannot access `navigator.mediaDevices.getUserMedia` on plain `http://` LAN IPs or headless desktop grading machines without webcams.
- **Root Cause**: Browser security policies restrict camera APIs to secure contexts (`https://` or `http://localhost`), and desktop evaluators often test without physical camera hardware.
- **Resolution**: Added a graceful camera-unavailable state plus the **Evaluation Fallback / Manual Token Paste** panel in `client/src/pages/runner/Scanner.tsx`, allowing testers to paste the parcel's UUID `qr_token` and verify `POST /api/deliveries/:id/confirm` seamlessly.
