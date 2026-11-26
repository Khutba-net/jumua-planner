# API Reference

All endpoints live under `/api`, accept and return JSON, and are implemented in `src/app/api/**/route.ts`. 49 route files, 78 method handlers.

## Conventions

- **Auth:** the `session` cookie (httpOnly). Missing or invalid → `401 {"error":"Not authenticated"}`.
- **Subscription:** most signed-in routes also require an active subscription or trial → `403` with a paywall error (`SubscriptionError`).
- **Org routes:** use the active org from the context cookie; wrong role → `403`.
- **CSRF:** mutating requests must send an `Origin` matching the host → otherwise `403 Forbidden`.
- **Rate limits** (→ `429`): global 200 req/min per IP and Stripe checkout 3 per window per IP, both in `src/middleware.ts`. Auth routes add their own:

  | Route | Limit |
  |---|---|
  | `login` | 5/min per IP and 10/hour per email |
  | `signup`, `forgot-password` | 3/min per IP |
  | `resend-verification` | 2/min per IP |
  | `change-password`, `reset-password` | 5/min per IP |
  | `verify-email` | 10/min per IP |
- **Errors:** `{"error": "<message>"}` with a matching HTTP status (`handleApiError`).
- **Validation:** request bodies are checked with zod (`src/lib/validations.ts`) → `400` on failure.

Auth column: **public** = no session, **user** = signed in, **org** = signed in + org membership/role, **admin** = platform admin.

## Auth

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/auth/signup` | public | Create account, send verification code |
| POST | `/auth/login` | public | Start session |
| POST | `/auth/logout` | public | End current session |
| POST | `/auth/verify-email` | user | Confirm email with code |
| POST | `/auth/resend-verification` | user | Resend code |
| POST | `/auth/forgot-password` | public | Email a reset link (same response whether or not the email exists) |
| POST | `/auth/reset-password` | public | Set new password with token; revokes all sessions |
| POST | `/auth/change-password` | user | Change password; revokes other sessions |
| DELETE | `/auth/delete-account` | user | Delete personal data, an org, or all |

## Current user

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/me` | user | Lightweight profile + active context (used on every page load) |
| GET, POST | `/context` | user | List memberships / switch active org (membership checked) |
| GET | `/dashboard` | user | Context-aware dashboard data |
| GET, PUT | `/settings` | user | Read/update settings |
| POST | `/settings/avatar` | user | Upload avatar |
| GET | `/export` | user | Export the user's data |
| GET, POST | `/setup` | user | Onboarding (create org/mosques/khatibs) |
| POST | `/contact` | user | Institution plan inquiry |
| GET, PATCH | `/notifications` | user | List / mark all read |
| PATCH | `/notifications/[id]` | user | Mark one read |

## Sermons and annual plan

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET, POST | `/sermons` | user | List / create (auto-allocates date, theme, sub-topic) |
| GET, PUT, DELETE | `/sermons/[id]` | user | Read / update (with conflict check) / delete |
| POST | `/sermons/[id]/duplicate` | user | Copy a sermon |
| GET, POST | `/sermons/[id]/feedback` | user | Review feedback |
| POST, DELETE | `/sermons/[id]/references` | user | References (UI hidden since 2026-09-24) |
| GET, POST | `/themes` | user | List / create themes |
| GET, PUT, DELETE | `/themes/[id]` | user | Theme CRUD |
| POST | `/themes/import` | user | Import a plan |

## Organizations

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/org/dashboard` | org | Org overview |
| POST | `/org/leave` | org | Leave the active org |
| GET, POST | `/org/members` | org | List / invite khatibs (quota enforced) |
| PUT, DELETE | `/org/members/[id]` | org | Change role / remove (cleans up assignments) |
| GET | `/org/members/[id]/sermons` | org | A khatib's sermons |
| GET, POST, PUT, PATCH, DELETE | `/org/schedule` | org | Friday assignments: list, assign, swap, bulk reassign, remove |
| GET, POST | `/org/mosques` | org | List / add mosques (institution) |
| GET, PUT, PATCH, DELETE | `/org/mosques/[id]` | org | Mosque CRUD and theme override |
| POST | `/org/mosques/[id]/detach` | org | Unlink a mosque |
| GET, POST | `/invite/[code]` | public | View / accept khatib invite |
| GET, POST | `/mosque-invite/[code]` | public | View / accept mosque-admin invite |

## Billing

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/stripe/checkout` | user | Create Checkout session (`plan`, `interval: monthly|yearly`) |
| POST | `/stripe/portal` | user | Open Stripe Customer Portal |
| GET | `/stripe/subscription` | user | Current plan, status, quotas |
| POST | `/stripe/webhook` | Stripe signature | `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.payment_failed` |

## Platform admin

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/admin/stats` | admin | Users, orgs, subscriptions overview |
| GET | `/admin/institutions` | admin | List orgs/institutions |
| GET, PATCH, POST, DELETE | `/admin/institutions/[id]` | admin | Billing status, quotas, create Stripe subscription, delete |
| POST, DELETE | `/admin/users/[id]` | admin | Demo access / delete user |

## Ops and dev

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/cron/cleanup` | `Authorization: Bearer $CRON_SECRET` | Delete expired sessions and tokens (Vercel cron, 03:00 UTC) |
| GET, POST | `/seed` | disabled in production; needs `ALLOW_SEED` | Demo data |
| GET | `/dev/email-preview` | user | Render email templates (no production guard — see security.md) |
