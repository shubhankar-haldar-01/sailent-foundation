# ARCHITECTURE.md — implemented architecture

Verified against the code on 2026-10-06, with §1, §7–§11 updated for Phase 14 on 2026-10-07 (a snapshot). Everything below is **IMPLEMENTED** unless it is labelled **PLANNED**. The original design documents are `docs/architecture.md`, `docs/api-architecture.md` and `docs/phase-0-decisions.md`. Several of their statements are outdated; see `DEVELOPMENT_STATUS.md` §9.

---

## 1. System overview

```mermaid
flowchart LR
  B[Browser] -->|HTML, RSC| W[apps/web<br/>Next.js 16]
  B -->|/api/bff/* with cookie| W
  W -->|server-side fetch<br/>Bearer token| A[apps/api<br/>NestJS /api/v1]
  RZ[Razorpay] -->|webhook| A
  B -->|checkout.js| RZ
  A --> PG[(PostgreSQL<br/>Drizzle)]
  A --> R[(Redis)]
  A --> R2[(Cloudflare R2<br/>public + private)]
  A -->|BullMQ jobs| R
  WK[apps/worker<br/>BullMQ] --> R
  WK --> PG
  WK --> BR[Resend email API]
```

There are three deployables and one shared database. The packages are consumed as workspace dependencies:
- `packages/database`: Drizzle schema, migrations, client, seed and guarded scripts.
- `packages/validation`: Zod schemas and the shared domain rules.
- `packages/types`: money, API envelope and auth contracts.
- `packages/config`: environment schemas, constants, ESLint and tsconfig presets.
- `packages/ui`: tokens and components.
- `packages/documents`: the PDF documents (the donation receipt, and the drawing helpers and logo the event pass shares). Server-side only (pdf-lib), used by the worker (email attachments) and the API (the receipt download); the web app never imports it.

**Production topology (Phase 14, prepared, NOT deployed):** three Google Cloud Run services in `asia-south1` — `sailent-web` (public), `sailent-api` (public: the web server and Razorpay's webhook call it) and `sailent-worker` (internal ingress, exactly one instance, CPU always allocated because it consumes queues outside any request). Supabase Postgres (session pooler, TLS verified), Memorystore Redis over a private VPC, Cloudflare R2, Resend, optional Sentry. Each service has its own container image (`apps/*/Dockerfile`) and service template (`infrastructure/cloud-run/`); secrets come from Secret Manager. The full diagram, settings and procedures are in `DEPLOYMENT.md` §8 and §11–§21.

## 2. Frontend — `apps/web`

- **Framework:** Next.js 16 App Router (upgraded from 15.5 on 2026-11-21) with React 19 server components by default, and Tailwind v4. Builds use Turbopack, Next 16's default.
- **Route groups:** `(public)` is the site, `(dashboard)/dashboard` is the donor area, and `admin` holds `admin/login` and `admin/(workspace)`.
- **Public content** goes through `src/lib/content/*`:
  - `loadContent({ fromApi, fallback })` calls the API server-side via `createServerApiClient()` using `API_URL`, with a 10s timeout.
  - When the API fails **and** mock data is enabled, it falls back to fixtures in `src/lib/mock`.
  - `publicCache(tag)` = `{ revalidate: 300, tags: [tag] }`. Admin server actions call `revalidateTag` and `revalidatePath` after writes.
- **Admin data** goes through `src/lib/admin/api.ts` (`adminFetch`, which uses the staff token and `no-store`) and `src/lib/admin/actions.ts`. That file holds about 70 server actions and does no permission checks of its own; the API enforces them.
- **Donor data** goes through `src/lib/donor/*` (`donorFetch`, actions, `readDonorViewer`).
- **BFF** `src/app/api/bff/[...path]/route.ts`: proxies browser calls to the API. It attaches the donor token for `me/*` paths and the staff token for everything else. Since Phase 12 it first refuses (403) any POST/PATCH/PUT/DELETE whose `Origin` is not this site, `NEXT_PUBLIC_APP_URL` or `TRUSTED_ORIGINS` — or, with no `Origin`, lacks `Sec-Fetch-Site: same-origin` (`src/lib/security/origin-check.ts`).
- **Security headers** (`next.config.ts`): `nosniff`, `Referrer-Policy`, `X-Frame-Options: DENY`, `Permissions-Policy`, a Content-Security-Policy (`src/lib/security/content-security-policy.ts`, Razorpay Checkout allowed) and, for `APP_ENV=production`, HSTS.
- **Startup** (`src/instrumentation.ts`): validates `webEnvSchema` and refuses to start production with mock data or the internal secret / client-IP header missing.
- **Organisation details** (Phase 13, `src/lib/content/organisation.ts`): the footer, `/contact`, `/about`, the site-wide JSON-LD and the "years of service" figure read `GET /settings/public` (Admin → Settings). An unset detail is left out; `lib/demo-org.ts` fills gaps only while mock data is on, never in production. The loader never throws (it feeds every page's footer).
- **Interior page banners** (2026-12-05, `src/lib/content/page-banners.ts`, `AGENTS.md` §11 item 59): Campaigns, Programs, Stories, Events, About, Team, Blog and Contact open with `components/sections/page-banner.tsx` (one warm card: the page's words beside one photo that fades into it), whose photo comes from one cached read of `GET /page-banners` (tag `page-banners`, refreshed by the admin's save). Staff set one library photo per page in Admin → Page banners (`PUT /admin/page-banners/:page`, `page.update`; table `page_banner_images`, migration `0046`). With none set, or the API unreachable, a page shows its standard photo from `public/images/`; the loader never throws.
- **Public forms** (Phase 13): the contact form and newsletter sign-up are server actions (`src/lib/communications/actions.ts`) forwarding the client address; newsletter links land on `/newsletter/confirm` and `/newsletter/unsubscribe`, which act only on a button press.
- **Search and FAQ** (Phase 13): `/search` is a GET form whose results come from `GET /search` on the server (published content only). **The `/faq` page was removed on 2026-12-01 (`AGENTS.md` §11 item 42; it redirects to `/contact`)**: `GET /faqs` and Admin → FAQs remain, but no public page reads the general questions. Fixtures are only the development fallback.
- **Staff account pages** (Phase 13): `/admin/accept-invite`, `/admin/forgot-password`, `/admin/reset-password` are reachable without a session (the proxy's allow-list); the token is read from the link's `#` fragment in the browser.
- **Proxy** `src/proxy.ts` (Next.js's middleware, renamed in Next 16; it always runs on Node) checks only that the session cookie *exists* for `/admin/*` and `/dashboard/*`. This is for redirect UX; it is not authorization.
- **Tokens:** `src/lib/auth/token-store.ts` keeps one httpOnly JSON cookie per audience: `{accessToken, refreshToken, expiresAt, actor}`. It refreshes 60s before expiry. There is a known risk: a refresh during a server-component render cannot set the cookie (see `SECURITY.md`).
- **SEO:** `src/lib/seo/*` provides `buildMetadata`, canonical URLs, JSON-LD builders and the sitemap segments (route handlers `sitemap*.xml`).
- **Design system:** `packages/ui/src/styles/tokens.css` (OKLCH tokens and utilities such as `hover-lift`, `rise-in`, `band-y` and `rail`), with Radix-based primitives.
- **Homepage composition:** `getComposedPage('home')` reads the page composer's published page. If none exists, the canonical order hard-coded in `src/app/(public)/page.tsx` is used.

## 3. Backend — `apps/api`

- NestJS. The global prefix is `api/v1` (`packages/config` `API_PREFIX`). There are 30 modules (Volunteers removed 2026-11-22) (`src/app.module.ts`): Database, Redis, Queue, Audit, Security (field encryption, Phase 12), Auth, Content, Users, Catalog, Products, Donations, Events, Team, Impact, Me, Donors, Settings, Stories, Blog, Pages, Storage, Media, Documents, Notifications, Communications (contact + newsletter, Phase 13), Dashboard (Phase 13), Faqs (general FAQs, Phase 13), Search (Phase 13), Reports and Health.
- **Request pipeline:**
  1. `RequestIdMiddleware` sets the request ID.
  2. helmet; HSTS is enabled in production only.
  3. CORS, allow-listed by `CORS_ORIGINS`.
  4. Throttler: Redis Lua storage, global 100/min, with per-route limits.
  5. `AuthGuard`: `@Public`, then bearer JWT, audience, permissions, and the `@Sensitive` freshness check. A `@Public` route resolves no caller at all; the one that needs an optional donor (`POST /events/:id/order`) resolves it itself with the guard's `resolveActor`.
  6. A per-route `ZodValidationPipe`.
  7. Controller → service → Drizzle.
  8. `ResponseInterceptor` wraps the result in the envelope.
  9. `AllExceptionsFilter` handles errors.
- **Envelope:** `{success:true,data,meta}` on success and `{success:false,error:{code,message,details,requestId}}` on error. `@RawResponse()` opts out; the webhook uses it.
- **Public content endpoints:** `src/modules/content` covers programmes, campaigns (with `sort=featured`, status filters and search), stories, events, team, impact, blog and pages.
- **Admin endpoints:** under `/admin/*` in each module, guarded by `@RequirePermission`. Sensitive ones also need `@Sensitive` re-authentication.
- **Health:** `GET /api/v1/health` (liveness) and `/health/ready` (DB, Redis, queue).
- **Swagger:** `/api/v1/docs` when `SWAGGER_ENABLED`. Production refuses it.

## 4. Database

PostgreSQL with Drizzle: 47 tables, migrations `0000`–`0022`. RLS is enabled with **no policies** on every table, and the app connects as the owner. Full detail is in `DATABASE.md`.

## 5. Authentication and authorization

```mermaid
sequenceDiagram
  participant B as Browser
  participant W as Next.js (server action / BFF)
  participant A as API AuthService
  participant D as Postgres
  B->>W: email + password (staff) / email + OTP (donor)
  W->>A: POST /auth/staff/login | /auth/donor/otp/verify | /auth/donor/signup/verify
  A->>D: verify Argon2id / hashed OTP, create session (token family)
  A-->>W: access JWT (sub,aud,sid; 15m) + opaque refresh token
  W-->>B: Set-Cookie httpOnly sailent_*_session
  B->>W: later request
  W->>A: Authorization: Bearer <access>
  A->>D: session live? load permissions (per request)
  A-->>W: data (envelope)
```

- **Who signs in how (owner decision, Phase 12):**
  - **Staff:** email and password (Argon2id), lockout after 5 failures for 15 minutes, `@Sensitive` re-authentication. **Staff TOTP/2FA is not required and not implemented**, by owner decision; do not add it unless the owner asks.
  - **Donors:** a six-digit code by email, sent only to an address held by a donor account. (Until 2026-11-22 a live volunteer record also qualified; the volunteer programme was removed and its tables are kept, unused.)
  - Every email address is normalised with `normaliseEmail()` (`packages/validation`).
  - A donor's address changes only through a code sent to the new address (`POST /me/email/change`, `POST /me/email/verify`).
- **Access JWT:** **HS256 only** — signed with an explicit algorithm and verified with `algorithms: ['HS256']` (`token.service.ts`). Per-audience key derived from `JWT_ACCESS_SECRET`. The session row is checked on every request, so logout and revocation take effect at once.
- **Refresh tokens:** opaque; stored as SHA-256 in `sessions`; rotated within a family. Rotation claims the old token atomically (`UPDATE … WHERE revoked_at IS NULL RETURNING`, in one transaction with the new session); a second use — including the loser of a race — revokes the family.
- **Client addresses:** the API records and rate-limits on the address the web server vouches for (`x-sailent-client-ip` with `INTERNAL_API_SECRET`), otherwise the connecting address — never `X-Forwarded-For` (`requestClientIp()`, `common/security/internal-request.ts`).
- **Audit:** sign-ins, failures, lockouts, re-authentication, logout, refresh-token reuse and email changes are written to `audit_logs`, without passwords, codes, tokens or PANs.
- **PAN at rest:** `FieldEncryptionService` (AES-256-GCM, `FIELD_ENCRYPTION_KEY`) encrypts `donors.tax_id_number`; donors see only a masked value.
- **Authorization:** permission strings, deny-by-default. Permissions are resolved from the database on every request. There is one role, `SUPER_ADMIN`.

## 6. Donation and payment flow (implemented)

```mermaid
sequenceDiagram
  participant B as Donor browser
  participant W as Next.js
  participant A as API
  participant D as Postgres
  participant R as Razorpay
  participant Q as Redis/BullMQ
  participant K as Worker
  B->>W: choose items / amount
  W->>A: POST /donations (slug, product ids+qty, customAmount, donor)
  A->>D: load campaign (active, !hasEnded, stopAtGoal), price lines from DB,<br/>lock limited units (FOR UPDATE, 30-min holds),<br/>insert donation + items + payment (pending) [1 tx]
  A->>R: create order (amount paise, INR, payment_capture=1)
  A-->>B: order id, key id
  B->>R: Razorpay checkout
  B->>A: POST /donations/:id/verify-payment (order, payment, signature)
  A->>A: HMAC check, order match, re-fetch payment: captured & amount match
  R->>A: POST /payments/razorpay/webhook (raw body + signature)
  A->>D: insert payment_webhooks (unique event id) → dedupe
  A->>D: DonationCaptureService [1 tx]: conditional status update,<br/>counters (FOR UPDATE), payment txn, receipt number
  A->>Q: enqueue email donation.confirmation (jobId = receipt)
  K->>Q: consume 'email'
  K->>BR: Resend send
  B->>W: /donation/[reference] polls status
```

- **Reconciliation and expiry (Phase 11):** the worker schedules `payments.reconcile`, which calls the API's internal `POST /internal/payments/reconcile` (shared `INTERNAL_API_SECRET`); the API checks pending donations against Razorpay's order payments, captures through the same path, and cancels unpaid ones after 24 h. `POST /donations` accepts an `Idempotency-Key` (Redis). The web server forwards the real client address for rate limiting (`DEPLOYMENT.md` §6a).
- **Not implemented:** a webhook queue (it is processed inline) and refunds (by decision).
- **Ended campaigns:** `hasEnded()` (`packages/validation`) closes a campaign at the end of its `end_date` (IST), both at checkout and in the API's `donation` state. With no `end_date`, a campaign is ongoing.
- **Without Razorpay keys** (local development): the pending donation is committed first, then order creation fails with HTTP 503 and the row stays `pending`. See `DEPLOYMENT.md` §6.

### Paid event orders (2026-11-27; `AGENTS.md` §11 item 35)
- **Order.** `POST /events/:id/order` records each Razorpay order in `event_payment_orders` (migration 0040; RLS in 0041), together with who the booking is for. That is the email, name, phone, passes and activity, plus, for a guest, when the email was verified by OTP. The route is `@Public()`, so it resolves a signed-in donor's session itself (`EventRegistrationsController.optionalDonor`).
- **Three ways to complete, one rule.** Each of them goes through `EventRegistrationsService.register()`, under the event's row lock:
  - the browser (`/register` or `/public-register`, with the checkout signature);
  - the `payment.captured` webhook;
  - reconciliation (`reconcileWaiting`: orders older than 15 minutes, abandoned after 24 hours).

  The webhook and reconciliation reach the events module through `PaymentOrderHandlers` (`donations/payment-order-handlers.ts`). DonationsModule provides that registry and `EventRegistrationsService` registers itself in it on start: EventsModule imports DonationsModule, so the reverse import would be a cycle.
- **Outcomes.**
  - Booked: the order becomes `registered` in the same transaction as the booking.
  - Refused (full, closed, past the deadline, or a payment that does not match the order): the order becomes `needs_review` with the reason, and the webhook row too. It is listed under Payment exceptions for a staff refund, and nothing moves money.
  - A completion that loses the race gets the booking that won it. The browser receives the booking, with its signature checked; the webhook records "already".

### Concurrency guarantees (2026-11-27)
What keeps each rule true when two things happen at once, and the test that holds it there (API tests run against the real Postgres).

| Rule | Held by | Test |
|---|---|---|
| A pass is admitted once, however many desks scan it | `checkInPass` locks the booking row (`FOR UPDATE`) and re-reads the pass inside the lock; the second scan is told "already admitted at …" | `events.spec` › "the gate under simultaneous actions"; e2e `gate.spec` |
| Two people on one booking, scanned at once, are both kept | the same lock; each stamp is written to the list read under it | same |
| Cancelling while being scanned cannot undo an admission or free a seat that is in use | `cancelMine` locks the event and then the booking (the order `register` uses) and re-checks the status | same (forced with a held lock) |
| The attendance sheet keeps a gate time recorded at the same moment | `markAttendance` locks its rows in id order (two sheets cannot deadlock) | same |
| The last seat goes to one person | `register` locks the event row and counts seats inside the lock | `events.spec` › "capacity, under concurrency" |
| One booking per email per event; one booking per payment | unique indexes, with readable refusals checked under the lock | `events.spec` |
| Browser, webhook and reconciliation completing one paid order give one booking | the event lock and the booking checks; the order row is marked in the same transaction | `events.spec` › "paid events: the money and the place stay together" |
| A campaign donation is captured once | a conditional update (`WHERE status <> 'successful'`); counters under a row lock; the receipt number from an atomic counter in the same transaction | `donations.spec` (incl. "gives captures at the same moment distinct numbers, skipping none") |
| A webhook delivered twice is processed once | `payment_webhooks` unique on the provider's event id | `donations.spec` |
| A one-time code cannot be guessed more than five times, however many guesses arrive at once | one `UPDATE … SET attempts = attempts + 1 WHERE attempts < 5 … RETURNING` claims a try **before** the code is compared (`common/security/otp-attempts.ts`): event registration, donor sign-in, email change | `events.spec`, `auth.spec`, `me.spec` |
| An after-payment 80G claim is written once | a conditional, write-once update; the wrong-email lockout is a Redis `INCR` | `donations.spec` › "gives one success to two submissions racing" |
| Gate screens show the other gates' work, and survive a bad connection | the hub re-reads the events as JSON every 10 s; the scanner reads bookings changed since its last answer every 5 s (`updatedSince`, 15 s overlap), dropping an answer that overlapped its own check-in. Both go through the BFF on one scheduler (`useVisiblePoll`), never `router.refresh()` or a server action; a failure keeps the last data on screen | web `gate-hub-live`, `use-gate-catch-up`, `gate-kiosk-view` tests; e2e `gate.spec` |

### Homepage Featured Campaigns ordering
- **Live data:** the API orders `GET /api/v1/campaigns?sort=featured` by `is_featured DESC`, `featured_order ASC` (NULLs last), `end_date ASC` (NULLs last), then `created_at`, `id`. The web (`getFeaturedCampaigns()` in `apps/web/src/lib/content/campaigns.ts`) keeps that order, removes campaigns not taking donations (`acceptsDonationsNow()`), and caps the list at 12.
- **Fixture fallback only:** `apps/web/src/lib/featured-campaigns.ts` `orderFeaturedFirst()` applies the same rule to the mock data when the API is unavailable and mock data is enabled. It does not affect live data.
- *(Committed in `dd64d41`, 2026-10-06.)*

## 7. Storage

- `StorageService` (`apps/api/src/modules/storage`) talks to R2 through the AWS S3 SDK.
- **Public bucket:** served through `R2_PUBLIC_BASE_URL`.
- **Private bucket:** read only through presigned GET URLs (15 minutes for media, 5 minutes for documents).
- **Uploads:**
  - multer memory storage;
  - type checked by magic bytes (JPEG, PNG, WebP; plus PDF for documents);
  - size limits of 10 MB (media) and 25 MB (documents);
  - random object keys.
- **No local fallback.** When R2 is not configured, uploads return 503.
- **Web:** `MEDIA_PUBLIC_BASE_URL` (equal to the API's `R2_PUBLIC_BASE_URL`) becomes one exact `images.remotePatterns` entry at build time (Phase 13); since Phase 14 it is validated — https in production, no credentials, query, fragment or wildcard — and an invalid value fails the build. Unset, no remote image is allowed. Local images live under `apps/web/public/images`.

## 8. Email, notifications, queues

- **Queue names:** `packages/config` and the worker's `src/queues`.
- **Producer:** the API's `QueueService` (BullMQ). Job IDs avoid colons (`jobKey()`).
- **Worker** (`apps/worker/src/main.ts`) consumes:
  - `example`;
  - `email`, dispatched by job name: donation confirmation, the donor login code (and email-change code), event registration and cancellation (the volunteer messages were removed on 2026-11-22), and since Phase 13 `contact.received` (to the organisation's contact email), `newsletter.confirm`, `staff.invite` and `staff.password_reset` (`processors/communications.processor.ts`);
  - `payments` (reconciliation schedule, Phase 11).
- **Declared but unconsumed:** `notifications`, `reports`, `cleanup`. Nothing enqueues to them: since Phase 13 the admin "retry" enqueues to `email` under the original job name (it used to go to `notifications` and send nothing). Retry is offered for `contact.received` and the Phase 10.11 set; never for jobs whose link held a token (`newsletter.confirm`, `staff.*`, `donor.login_code`).
- **Job defaults:** 3 attempts with exponential backoff; only `unreachable` provider errors throw (and retry), permanent ones are recorded `failed` and raise the in-app staff alert. Every attempt writes a `notifications` row (ids only — no token, link, address or message body). A contact message already recorded as sent is not emailed again.
- **Templates:** the `notification_templates` table, versioned, with HTML-escaped placeholders.
- **Health:** the worker serves `/health` (liveness) and `/ready` (Redis and database, 503 when either fails; no error text) on `PORT` or `WORKER_PORT` (default 4001), on all interfaces (Phase 14).
- **Failure visibility (Phase 14):** a job that exhausts its attempts is logged at error level and reported to error tracking (queue, job name, attempts — no payload); unhandled rejections are reported; an uncaught exception is logged, reported and ends the process (Cloud Run restarts it).
- **Shutdown:** SIGTERM stops the workers taking jobs, waits for running ones (30 s cap), flushes error reports and closes Redis and the database.
- **Scheduled jobs (audited in Phase 14):** reconciliation is the only schedule. Counter drift, cleanup and reminders were reviewed and are not needed now: expired sessions, codes and tokens are refused at use. `DEPLOYMENT.md` §18 has the table.
- **Out of scope:** SMS, and SENDING newsletters (the platform records double-opt-in consent only).

## 9. Caching

- **Next.js data cache:** `revalidate: 300` with tags, revalidated by admin actions. Since Phase 14 the content sitemaps render per request (their fetches use the same 300 s cache); `sitemap-pages.xml` is static for 3600 s.
- **Build independence (Phase 14):** the web build fetches nothing — `loadContent` and `getOrganisation` call `connection()` while `next build` runs, which makes the route render per request instead (`requestTimeOnly()` in `lib/content/source.ts`). The six slug `generateStaticParams` were removed for the same reason.
- **Redis:** throttler counters (Lua script) and BullMQ.
- **No application-level cache** in the API.

## 10. Deployment

- **Exists:**
  - the **production Supabase database** (owner, 2026-10-06). Its state is unverified; agents have no access (`AGENTS.md` §8);
  - local Postgres and Redis;
  - CI.
- **Does not exist:** any staging environment; any deployed application.
- **Hosting (owner decision): Google Cloud Run** for the web, API and worker (persistent processes, decision A12). Earlier documents named Vercel and Render/Railway; those are superseded.
- **In the repo since Phase 14:** a Dockerfile per service (multi-stage, production dependencies, non-root, no migrations at start); the web uses Next's standalone output and `start-standalone.cjs` (validates the environment before serving); Cloud Run service templates and a Cloud Build file that builds and pushes but never deploys (`infrastructure/cloud-run/`); `pnpm check:deploy` (static rules) and `pnpm check:web-build-isolation`.
- **Runtime port:** each service listens on `PORT` when set (Cloud Run), else its own `API_PORT` / `WORKER_PORT`.
- **Not provisioned (human):** the Google Cloud project, Secret Manager entries, Memorystore, the VPC, DNS and TLS, uptime checks.
- **Local development:** `infrastructure/docker-compose.yml` (Postgres 17 + Redis 7). See `DEPLOYMENT.md`.

## 11. Monitoring and logging

- **API:** `nestjs-pino` with redaction (auth headers, cookies, the internal-secret and idempotency headers since Phase 14, password, OTP, token, PAN, phone and email paths). Request IDs are propagated.
- **Worker:** its own pino logger with redaction.
- **Log format (Phase 14):** JSON lines on stdout; outside development each carries `severity` (Cloud Logging's level), `service` and `environment`.
- **Health (Phase 14):** API `/api/v1/health` (liveness) and `/api/v1/health/ready` (database → 503 when down; Redis/queues → `degraded`); worker `/health` and `/ready`; web `/api/health` (no-store). No endpoint returns error text.
- **Error tracking (Phase 14):** a Sentry-compatible reporter in `packages/config` (no SDK), used by the API (5xx and start-up failures), the worker (exhausted jobs, unhandled errors) and the web server (`onRequestError`). Off unless `SENTRY_DSN` is set; every event is scrubbed (`SECURITY.md` §2 "Error tracking"). Browser errors are not collected.
- **Analytics:** none (GA4 deferred to a consent decision).
- **Audit trail:** the `audit_logs` table records about 60 mutation actions (see `SECURITY.md`).

## 12. Testing architecture

- **Vitest** in every package:
  - web uses jsdom, and `server-only` is aliased to a stub;
  - the API uses SWC.
- **API integration tests** (`apps/api/test`) run against real local Postgres and Redis (`TEST_DATABASE_URL`). They refuse a remote database unless `ALLOW_REMOTE_TEST_DB=true`.
- **Playwright** (`apps/web/e2e`):
  - **Projects:** desktop, tablet (iPad Mini, WebKit), mobile (Pixel 5) and mobile-xs (320px).
  - **Servers:** it starts its own API on 4100 and web on 3100, against `E2E_DATABASE_URL` (`sailent_e2e`) and Redis DB 2.
  - **Global setup** creates the staff and donor sessions.
- **CI** (`.github/workflows/ci.yml`):
  - **quality job:** lint, typecheck, migrate, seed, test, build, format.
  - **security job:** `pnpm audit` and gitleaks.
  - E2E does **not** run in CI.

## 13. Important architectural decisions (implemented)

| Decision | Where |
|---|---|
| A1 Browser never calls the API; BFF + httpOnly cookies | `app/api/bff`, `lib/auth/token-store.ts` |
| A2 Integer paise | `packages/types` `Paise`, `_shared.ts` `money()` |
| A3 Server is the truth for payment | `payment-verification.service.ts` |
| A5 Donation header + snapshotted line items | `donations`, `donation_items` |
| A6 Counters only in the capture transaction | `donation-capture.service.ts` |
| A7 Gapless per-FY receipts | `receipts.service.ts`, `receipt_sequences` |
| A9 Permission strings, deny-by-default, 5-minute re-auth | `auth.guard.ts`, `@Sensitive` |
| A12 Persistent API process with a real connection pool | `packages/database/src/client.ts` |
| A13 `VOL-YYYY-NNNNN` gapless volunteer IDs | `volunteer_sequences` |
| A14 No number unless the database produces it | content layer and components |
| Shared domain rules in `packages/validation` | lifecycle, progress, `hasEnded`, composition |

Decisions that are **not** implemented as documented:
- **A4:** the webhook is processed inline, not through a queue.
- **A8:** superseded — staff TOTP/2FA is **not required**, by owner decision (2026-10-07). Staff use email and password.
- **A10:** there is no database-level audit-log immutability.

See `DEVELOPMENT_STATUS.md` §9.
