# Ubuntu — Project Specification

## Overview

**Ubuntu** is a hyper-local South African e-commerce last-mile delivery and trust platform tailored for independent township and suburban clothing brands (such as Kasi streetwear labels and independent sneaker resellers).

## Architectural Goals

1. **Sub-Minute Order Handoffs**: Streamlined dispatch label generation, runner assignment, and QR-verified buyer delivery handoffs designed for high-velocity local fulfillment.
2. **Immutable State Machine Audit Trail**: Every parcel lifecycle transition is strictly validated and persisted as an append-only audit trail in PostgreSQL so sellers, runners, and buyers have a tamper-evident record of custody.
3. **POPIA-Compliant Public Parcel Tracking Without Authentication**: Public tracking links expose real-time parcel status, ETA, and coarse location milestones without requiring buyer login, while strictly obfuscating all personally identifiable information (PII) in accordance with South Africa's Protection of Personal Information Act (POPIA).

## Actor Roles

| Role | Responsibilities |
| :--- | :--- |
| **SELLER** | Creates dispatch labels, configures parcel details, assigns runners, and monitors outgoing fulfillment. |
| **RUNNER** | Accepts assigned packages, advances parcel states through valid delivery stages, and scans buyer QR tokens to confirm final handoff. |
| **PUBLIC BUYER** | Tracks real-time parcel ETA, state progression, and general delivery zone without logging in, and presents a verification QR token at delivery. |

## Tech Stack

- **Backend (`api/`)**: NestJS, TypeScript, Prisma ORM, PostgreSQL (hosted on Supabase), Passport / JWT Authentication, `class-validator` & `class-transformer`
- **Frontend (`client/`)**: React (Vite SPA), TypeScript, Tailwind CSS, React Router, Lucide Icons (`lucide-react`), Supabase JS client (`@supabase/supabase-js`), QR code generation (`qrcode.react`) & HTML5 QR scanning (`html5-qrcode`)
- **Documentation (`docs/`)**: Architectural specifications, diagrams, and visual walk-through screenshots (`docs/screenshots/`)

## Monorepo Structure

```text
ubuntu/
├── api/                  # NestJS + TypeScript + Prisma + PostgreSQL (Supabase)
├── client/               # React + Vite + Tailwind CSS + TypeScript
├── docs/                 # Architectural specifications and diagrams
│   └── screenshots/      # Asset folder for visual walk-throughs
├── .gitignore
├── PROJECT_SPEC.md
└── AI_RULES.md
```
