# Contributions & Authorship Statement

- **Author**: **Kamogelo Austin Tlhako** (Solo Capstone Developer)
- **Project**: **Ubuntu** — Trust-First Last-Mile Urban Logistics for Township & Independent E-Commerce

## Declaration of Individual Authorship

I confirm that 100% of the architecture, code, tests, documentation, and deployment configuration in this repository was designed, implemented, and verified individually as a solo capstone project across all system layers:

1. **Architectural Design, Data Model & Prisma Schema**
   - Authored [`PROJECT_SPEC.md`](PROJECT_SPEC.md) and [`AI_RULES.md`](AI_RULES.md) defining sub-minute order handoffs, strict state transitions, and POPIA privacy guarantees.
   - Designed and modeled [`api/prisma/schema.prisma`](api/prisma/schema.prisma) (`User`, `Delivery`, `DeliveryEvent`, `Role`, `DeliveryStatus`), [`api/prisma.config.ts`](api/prisma.config.ts), and South African township/suburban seed data in [`api/prisma/seed.ts`](api/prisma/seed.ts).

2. **NestJS Backend, State Machine & POPIA Privacy Engine**
   - Built [`api/src/auth/`](api/src/auth/auth.module.ts) (`AuthService`, `AuthController`, `JwtStrategy`, `JwtAuthGuard`, `RolesGuard`, `@Roles`, `@CurrentUser`, DTOs, and preset demo login).
   - Implemented [`StateMachineService`](api/src/deliveries/state-machine.service.ts) enforcing the delivery lifecycle transition matrix with HTTP `400 Bad Request` rejections on illegal jumps.
   - Implemented [`DeliveriesService`](api/src/deliveries/deliveries.service.ts), [`DeliveriesController`](api/src/deliveries/deliveries.controller.ts), and [`TrackingController`](api/src/deliveries/tracking.controller.ts), including transactional `DeliveryEvent` logging, cryptographic `qr_token` verification, and database/service-layer POPIA PII obfuscation.

3. **React Frontend Dashboards, QR Label Generator & Camera Scanner**
   - Built [`client/src/services/api.ts`](client/src/services/api.ts), [`client/src/services/authContext.tsx`](client/src/services/authContext.tsx), [`Navbar.tsx`](client/src/components/Navbar.tsx), and [`ProtectedRoute.tsx`](client/src/components/ProtectedRoute.tsx).
   - Built Seller workflows ([`Dashboard.tsx`](client/src/pages/seller/Dashboard.tsx), [`NewDelivery.tsx`](client/src/pages/seller/NewDelivery.tsx), [`DeliveryDetail.tsx`](client/src/pages/seller/DeliveryDetail.tsx) with printable `qrcode.react` labels and audit timeline).
   - Built Runner workflows ([`Dashboard.tsx`](client/src/pages/runner/Dashboard.tsx) with tap-to-call and [`Scanner.tsx`](client/src/pages/runner/Scanner.tsx) with `html5-qrcode` + desktop evaluator fallback) and the public POPIA-masked tracker ([`TrackParcel.tsx`](client/src/pages/public/TrackParcel.tsx)).

4. **Unit & End-to-End Integration Test Suites**
   - Authored unit tests in [`state-machine.service.spec.ts`](api/src/deliveries/state-machine.service.spec.ts), [`roles.guard.spec.ts`](api/src/auth/roles.guard.spec.ts), [`auth.service.spec.ts`](api/src/auth/auth.service.spec.ts), and [`deliveries.service.spec.ts`](api/src/deliveries/deliveries.service.spec.ts).
   - Authored HTTP E2E suites in [`qr-verification.e2e-spec.ts`](api/test/qr-verification.e2e-spec.ts) and [`delivery-lifecycle.e2e-spec.ts`](api/test/delivery-lifecycle.e2e-spec.ts).

5. **Cloud Provisioning, CORS Hardening & Vercel Configuration**
   - Configured [`client/vercel.json`](client/vercel.json) SPA routing rewrites and security headers.
   - Hardened [`api/src/main.ts`](api/src/main.ts) dynamic CORS origin policies, validation pipes, graceful shutdown hooks, and production build scripts in [`api/package.json`](api/package.json), documented in [`DEPLOYMENT.md`](DEPLOYMENT.md).
