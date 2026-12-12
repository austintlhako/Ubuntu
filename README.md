# Ubuntu — Trust-First Last-Mile Urban Logistics for Township & Independent E-Commerce

**Ubuntu** is a hyper-local South African last-mile delivery and trust platform built for independent township and suburban clothing brands (such as Kasi streetwear labels and independent sneaker resellers).

---

## Problem Statement

Independent South African e-commerce sellers lose up to **35% of orders** due to delivery mistrust, package theft, and lack of verified handoffs. Buyers refuse upfront payment without real-time transparency, while couriers lack verifiable proof of physical handover.

## Solution Overview

**Ubuntu** bridges the township trust gap through four integrated pillars:

1. **Physical QR Dispatch Manifests**: Sellers generate `UBU-XXXXX` tracking codes and printable parcel labels embedded with a unique cryptographic UUID `qr_token`.
2. **Localized Runner Dispatch & Strict State Machine**: Couriers progress parcels through an enforced lifecycle (`PENDING → ASSIGNED → PICKED_UP → OUT_FOR_DELIVERY → DELIVERED`), with every illegal state jump rejected with HTTP `400 Bad Request` and every valid transition logged to an immutable PostgreSQL audit trail.
3. **POPIA-Compliant Zero-Auth Public Tracking**: Buyers track live status, courier updates, and masked recipient details (`/track/:trackingCode`) without creating an account, with all PII obfuscated at the database/service layer.
4. **Mutual Cryptographic QR Handover**: Deliveries can only enter the terminal `DELIVERED` state when the assigned runner scans (or verifies via fallback) the parcel's exact `qr_token` at doorstep handover.

---

## Architecture & Tech Stack

```text
┌───────────────────────────┐       HTTPS + JWT       ┌────────────────────────────────┐
│   React SPA (client/)     │ ──────────────────────▶ │   NestJS API (api/)            │
│   Vite + Tailwind CSS     │                         │   Auth, RBAC Guards,           │
│   qrcode.react            │ ◀────────────────────── │   StateMachineService,         │
│   html5-qrcode            │    JSON + POPIA Mask    │   Deliveries & Tracking        │
└─────────────┬─────────────┘                         └───────────────┬────────────────┘
              │                                                       │
              │ Supabase Realtime (optional)                          │ Prisma ORM (@prisma/adapter-pg)
              ▼                                                       ▼
┌──────────────────────────────────────────────────────────────────────────────────────┐
│                        PostgreSQL on Supabase (User, Delivery, DeliveryEvent)         │
└──────────────────────────────────────────────────────────────────────────────────────┘
```

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Backend API** | NestJS 12 + TypeScript | Modular REST API, JWT authentication, `@Roles` RBAC guards, validation pipes |
| **ORM & Database** | Prisma 7 (`@prisma/adapter-pg`) + PostgreSQL (Supabase) | Relational schema, transactional state updates, immutable `DeliveryEvent` audit trail |
| **Frontend SPA** | React 19 + Vite 8 + TypeScript + Tailwind CSS 3 | Seller dashboard, printable QR labels, mobile-first runner console, public buyer tracker |
| **QR & Icons** | `qrcode.react`, `html5-qrcode`, `lucide-react` | High-resolution label QR generation and live camera / manual fallback verification |
| **Testing** | Vitest + Supertest | Unit specs for `StateMachineService` / `RolesGuard` / `AuthService` and HTTP E2E specs |

---

## Local Setup (PowerShell & npm)

### Prerequisites
- Node.js 20+ and npm
- A Supabase (or local PostgreSQL) database

### 1. Backend (`api/`)

```powershell
cd api
Copy-Item .env.example .env
# Edit .env with your Supabase DATABASE_URL, DIRECT_URL, and JWT_SECRET
npm install
npx prisma generate
npx prisma db push
npm run db:seed
npm run start:dev
```

The API listens on `http://localhost:4000/api` by default.

### 2. Frontend (`client/`)

```powershell
cd client
Copy-Item .env.example .env
# Edit .env with VITE_API_URL="http://localhost:4000/api" and optional Supabase keys
npm install
npm run dev
```

The Vite dev server runs on `http://localhost:5173`.

### 3. Automated Verification

```powershell
cd api
npm test
npm run test:e2e
npm run lint
npm run build
cd ..\client
npm run lint
npm run build
```

---

## Screenshots Reference

Visual walk-through assets are organized under [`docs/screenshots/`](docs/screenshots/):

| File | View | Description |
| :--- | :--- | :--- |
| [`docs/screenshots/01_seller_dashboard.png`](docs/screenshots/01_seller_dashboard.png) | Seller Dashboard | Dispatch overview and delivery metrics |
| [`docs/screenshots/02_printable_qr_label.png`](docs/screenshots/02_printable_qr_label.png) | Printable QR Label | Generated parcel label with secure QR token |
| [`docs/screenshots/03_runner_mobile_queue.png`](docs/screenshots/03_runner_mobile_queue.png) | Runner Mobile Queue | Runner mobile view with tap-to-call |
| [`docs/screenshots/04_qr_scanner_handover.png`](docs/screenshots/04_qr_scanner_handover.png) | QR Scanner Handover | Live camera QR reader & manual verification fallback |
| [`docs/screenshots/05_popia_buyer_tracker.png`](docs/screenshots/05_popia_buyer_tracker.png) | POPIA Buyer Tracker | Zero-login public tracking page with obfuscated customer PII |

---

## Evaluator Demo Credentials

All seeded demo accounts use password `Ubuntu2025!` and are also available via the **Evaluator One-Click Demo Access** panel on `/login`:

| Role | Email | Password | One-Click Fast Login |
| :--- | :--- | :--- | :--- |
| Seller (Kasi Threads SA) | seller@kasithreads.co.za | Ubuntu2025! | Click "Login as Seller" button |
| Runner 1 (Sipho Dlamini) | sipho@runners.co.za | Ubuntu2025! | Click "Login as Runner 1" button |
| Runner 2 (Lerato Khumalo) | lerato@runners.co.za | Ubuntu2025! | Click "Login as Runner 2" button |

> Seeded public tracking example: `/track/UBU-84920` (no login required).

---

## Live Deployed URLs

- **Vercel Web Client URL**: `https://ubuntu-client.vercel.app` *(replace with deployed Vercel URL)*
- **Render / Railway Backend API URL**: `https://ubuntu-api.onrender.com/api` *(replace with deployed API URL)*

---

## Additional Documentation

- [PROJECT_SPEC.md](PROJECT_SPEC.md) — Architectural goals and actor roles
- [AI_RULES.md](AI_RULES.md) — Non-negotiable capstone engineering rules
- [DEPLOYMENT.md](DEPLOYMENT.md) — Production deployment guide and incident log
- [CONTRIBUTIONS.md](CONTRIBUTIONS.md) — Individual authorship statement
