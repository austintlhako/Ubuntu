# Ubuntu — AI & Engineering Rules

These are the non-negotiable solo capstone requirements for the **Ubuntu** monorepo (`api/` and `client/`). Every change and feature implementation must adhere strictly to all four rules below.

## 1. Real Database Persistence Only (No Mocks)

- **No in-memory fake mocks, stub repositories, or dummy arrays** for application state or API responses.
- All persistence, queries, and state updates must execute through **real database transactions via Prisma ORM and PostgreSQL**.

## 2. Strict State Machine Enforcement

- Parcel delivery statuses must follow a strictly enforced state machine transition graph.
- Invalid state jumps (for example, transitioning directly from `PENDING` to `DELIVERED`) **must be rejected with an HTTP `400 Bad Request`**.
- Every valid transition must be recorded in an immutable audit trail.

## 3. POPIA Compliance (PII Obfuscation)

- Unauthenticated public parcel tracking endpoints **must obfuscate buyer personally identifiable information (PII)**—including full names, phone numbers, exact street addresses, and email addresses—at the **database/service layer** before any response leaves the API.
- Never rely solely on frontend masking to hide sensitive buyer data.

## 4. Clean Build Guarantee

- **Zero TypeScript, linting, or Vite compilation errors** across both `api/` and `client/`.
- Both `api/` (`npm run build`, `npm run lint` / `tsc`) and `client/` (`npm run build`, `tsc`) must pass cleanly after changes.
