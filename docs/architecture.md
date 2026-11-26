# Architecture

## System diagram

```mermaid
flowchart LR
  B[Browser / PWA] -->|HTTPS| MW[Next.js middleware<br/>auth gate, CSRF, CSP, rate limit]
  MW --> P[Pages<br/>src/app/(app), auth, public]
  MW --> A[API routes<br/>src/app/api/*]
  A --> DB[(Neon Postgres)]
  A --> R[(Upstash Redis<br/>rate limits)]
  A --> E[Resend<br/>email]
  A --> S[Stripe<br/>Checkout, Portal]
  S -->|webhook| A
  C[Vercel Cron 03:00] --> A
  P & A --> SE[Sentry]
```

Everything runs as one Next.js 16 app deployed to Vercel serverless functions. There are no separate services.

## Request flow (signed-in API call)

1. `src/middleware.ts` generates a CSP nonce and sets security headers.
2. Public routes (landing, auth, invites, webhook) pass straight through.
3. Otherwise the session cookie must exist, or the user gets a 401 (API) or a redirect to `/auth/login` (page).
4. For mutating methods, the `Origin` host must match `Host` (CSRF), and the IP-based rate limit is checked.
5. The route handler calls `getUserId()` (`src/lib/auth.ts`), which verifies the hashed session in Postgres and, unless skipped, checks the subscription.
6. Org routes call `requireOrgContext(userId, roles)` (`src/lib/org-context.ts`) to resolve the active org from the cookie and check membership and role.
7. Queries go through `query` / `queryOne` / `withTransaction` (`src/lib/db.ts`) with parameterised SQL.
8. Errors become JSON via `handleApiError()` (`src/lib/api-utils.ts`) and are reported to Sentry.

> **Next 16 note:** the `middleware.ts` file convention is deprecated in Next 16 and renamed to `proxy.ts` (see `node_modules/next/dist/docs/01-app/02-guides/upgrading/version-16.md`). It still works. Renaming moves it from the edge runtime to the Node runtime, so test the Upstash rate limiter and CSP nonce after the rename. Tracked as an open item in the design doc.

## Code layout

```
src/
  middleware.ts         auth gate, CSRF, CSP nonce, rate limit
  app/
    page.tsx            landing page
    (app)/              signed-in pages: dashboard, sermons, themes (annual plan),
                        calendar, resources, settings, admin, org/*
    auth/               login, signup, verify-email, forgot/reset password
    api/                49 route files (78 method handlers)
  components/           RichEditor (TipTap)
  lib/
    db.ts               pg pool (max 5), query helpers, scrypt hashing, transactions
    session.ts          create/verify/delete sessions
    auth.ts             getUserId, requireSubscription
    org-context.ts      active org, memberships, roles, effective account type
    subscription.ts     plan/status checks
    stripe.ts           lazy Stripe client, price ids
    email.ts            11 Resend senders
    notifications.ts    in-app notifications
    hijri-events.ts     Umm al-Qura conversion, occasion list
    rate-limit.ts       Upstash sliding window + in-memory fallback
    validations.ts      zod schemas
    i18n.tsx            EN/AR dictionary, RTL
    migrate.ts          migration runner
migrations/             001–008 versioned SQL
scripts/                migrate.ts, reset/seed scripts
```

## External services

| Service | Used for | Failure behaviour |
|---|---|---|
| Neon Postgres | All data | App unusable; Sentry alerts |
| Stripe | Checkout, portal, webhooks | Stripe retries webhooks up to 3 days; upserts are idempotent |
| Resend | Transactional email | Email lost; invites can be resent from the UI |
| Upstash Redis | Rate limiting | Falls back to per-instance in-memory limits |
| Sentry | Error tracking | Skipped if DSN not configured |
| Vercel Cron | Daily cleanup of expired sessions/tokens | Rows accumulate until next run |

## Scaling

Current shape is fine for hundreds of mosques. For ~10,000:

- **DB connections:** each serverless instance opens a pool of up to 5. Use Neon's pooled (PgBouncer) connection string.
- **Indexes:** existing ones cover sessions, sermons by author/date/status, assignments by (org, date). Add (`author_id`, `scheduled_date`) if sermon lists slow down.
- **Fan-out work:** bulk reassignments send many emails inline. Move to a queue (e.g. Upstash QStash) with retries.
- **Read load:** dashboards and the annual plan are read-heavy; cache per org with short TTLs.
- **Thursday-night peak** before Jumu'ah: pre-compute "this Friday" per mosque.
