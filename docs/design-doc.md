# Design Doc: Khutba — Annual Khutbah Planning Platform

| | |
|---|---|
| **Status** | Implemented (live at khutba.net) |
| **Author** | MD Zulker Nyne |
| **Last updated** | 2026-11-23 |
| **Related** | [onboarding.md](onboarding.md), [architecture.md](architecture.md), [data-model.md](data-model.md), [security.md](security.md), [adr/](adr/) |

## 1. Context and problem

Imams and khatibs plan Friday sermons week to week. That makes it hard to cover topics coherently over a year, to line sermons up with Hijri occasions (Ramadan, Eid, Muharram), and — for mosques with several khatibs — to know who is giving which sermon on which Friday. Multi-mosque institutions additionally need to set themes centrally while letting each mosque adapt.

## 2. Goals

- A khatib can plan a year of sermons around themes and seasons and write them in one place.
- A mosque can assign khatibs to Fridays, swap them, and review sermons before delivery.
- An institution can manage several mosques, their admins and khatibs, with central theme control.
- Arabic and English are both first-class (RTL layout, Arabic editor).
- Paid plans with self-service billing, plus custom institution pricing.

## 3. Non-goals

- Real-time co-editing of a sermon.
- Audio/video recording or streaming of sermons.
- Native mobile apps (a PWA covers offline reading).
- Exact local moon-sighting dates (Umm al-Qura calculation is used; admins can adjust).

## 4. Users and tenancy

| Context | Roles | Scope of data |
|---|---|---|
| Personal | owner | Own themes, sermons, calendar |
| Organization (one mosque) | admin, khatib | Org's members, schedule, sermons submitted for review |
| Institution | institution admin, mosque admin, khatib | All mosques in the institution |
| Platform | platform admin | Everything, via `/admin` |

A user may belong to several organizations. The active context is chosen in a switcher, stored in a cookie, and re-validated against `org_members` on every request. The "account type" shown in the UI is derived from the active context, not stored on the user (since 2026-10-08).

## 5. Design overview

A single Next.js application on Vercel serves the marketing site, the signed-in app and a JSON API from the same codebase. All persistent state is in Neon Postgres. Stripe, Resend, Upstash Redis and Sentry are external services. See [architecture.md](architecture.md) for the diagram and request flow.

### 5.1 Annual plan model

The year is split into 4 seasons. Each season holds one or more main themes; each theme holds sub-topics ("sub-bouquets") of up to 4 sermons. The original strict 4×4×4 = 64 model was made elastic on 2026-09-10 because real calendars have 52–53 Fridays plus occasions.

### 5.2 Sermon auto-allocation

When a sermon is created without a date:

1. Pick the next Friday after today with no sermon for this owner/context.
2. Find the theme whose season covers that date.
3. Within it, pick the sub-topic with the fewest sermons (below the cap of 4).

If a Hijri event is attached, the sermon moves to the season that contains the event's Gregorian date. Eid falling on a Friday is detected with `isEidDate()`.

### 5.3 Hijri calendar

`src/lib/hijri-events.ts` converts dates with `Intl.DateTimeFormat("…-u-ca-islamic-umalqura")`. No third-party library and no network call. Known limitation: local moon-sighting can differ by a day.

### 5.4 Scheduling (organizations)

`friday_assignments` maps (organization, mosque, Friday date) → khatib member and sermon. A `UNIQUE(organization_id, mosque_id, friday_date)` constraint makes double-booking impossible at the database level. Swaps, temporary cover and bulk reassignment update this table and create notifications plus emails.

### 5.5 Approval workflow

Org sermons move through draft → submitted → approved / needs revision (plus delivered / skipped). Submissions notify admins; decisions notify the khatib with optional feedback.

### 5.6 Billing

Stripe Checkout creates subscriptions (Personal and Team, monthly or yearly, 14-day trial). A webhook (`checkout.session.completed`, `customer.subscription.updated|deleted`, `invoice.payment_failed`) upserts the `subscriptions` row keyed by `stripe_subscription_id`. Institutions get custom prices created from the admin panel. Access is enforced server-side in `getUserId()` → `requireSubscription()` on every API route.

## 6. Alternatives considered

| Decision | Chosen | Rejected | Why | ADR |
|---|---|---|---|---|
| Database | Postgres (Neon) | SQLite on a volume | Concurrency and serverless hosting | [0001](adr/0001-postgres-over-sqlite.md) |
| Auth | Custom DB sessions | Firebase Auth, HMAC tokens | Control, revocation, no per-user cost | [0002](adr/0002-custom-db-sessions.md) |
| Data access | Raw SQL via `pg` | Prisma | Cold starts, full SQL control | [0003](adr/0003-raw-sql-no-orm.md) |
| Tenancy | Shared schema, scoped by org id | Schema/DB per tenant | Simplicity at this scale | [0004](adr/0004-shared-schema-multi-tenancy.md) |
| Hosting | Vercel | Railway + Docker | Zero-ops deploys, cron, previews | [0005](adr/0005-vercel-hosting.md) |
| Rich text | TipTap | Plain textareas | Arabic formatting, alignment | [0006](adr/0006-tiptap-editor.md) |

## 7. Security and privacy

Summary only; detail in [security.md](security.md).

- Hashed opaque session tokens, scrypt passwords, hashed reset/verification tokens.
- Same-origin check on mutating requests, CSP with per-request nonces, zod validation, parameterised SQL.
- Rate limiting via Upstash (in-memory fallback).
- Users can export data (`/api/export`) and delete personal data, an org, or both.

## 8. Scalability

Current limits and the plan for growth are in [architecture.md § Scaling](architecture.md#scaling).

## 9. Testing

There is no automated test suite yet. Testing has been manual plus Sentry in production. See the plan in [CONTRIBUTING.md](../CONTRIBUTING.md#testing).

## 10. Open questions

- Should Hijri dates be adjustable per mosque (moon-sighting) rather than globally?
- Should tenant isolation move to Postgres row-level security?
- Should emails and bulk notifications move to a background queue?
- Is "next Friday" correct for mosques far from UTC? (Computed server-side today.)
- When should `src/middleware.ts` be renamed to `proxy.ts` (deprecated in Next 16)? See [architecture.md](architecture.md#request-flow-signed-in-api-call).
- Should the unused `prisma/`, `Dockerfile` and `start.sh` be deleted?
