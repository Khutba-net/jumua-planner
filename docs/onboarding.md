# Onboarding

Start here if you are new to Khutba. Plan on about half a day to read the docs and get the app running locally.

## 1. What the product does

Khutba lets imams (khatibs) plan a year of Friday sermons around themes and Hijri occasions. Mosques use it to assign khatibs to Fridays and review sermons before they are delivered. Institutions use it to run several mosques from one place. It is one Next.js 16 app on Vercel, backed by Neon Postgres. See the [design doc](design-doc.md) for the full picture.

## 2. Reading order

1. [design-doc.md](design-doc.md): the problem, goals, and the main designs (annual plan, auto-allocation, scheduling, billing).
2. [architecture.md](architecture.md): the system diagram, the path of a request through the code, and the code layout.
3. [data-model.md](data-model.md): the tables and migrations.
4. [adr/](adr/): why each technology was chosen. Read these before proposing a change of stack.
5. [api.md](api.md) and [security.md](security.md): look things up here as you need them.
6. [runbook.md](runbook.md): read it before your first on-call or production deploy.

## 3. Local setup

Prerequisites: Node 20+, a free Neon database (or any local Postgres 15+), and Stripe **test** keys.

```bash
npm install
cp .env.example .env          # minimum: DATABASE_URL, NEXT_PUBLIC_APP_URL=http://localhost:3100
npm run migrate               # applies migrations/001… in order, recorded in _migrations
npm run dev -- --port 3100    # email links default to :3100
```

Optional pieces. The app runs without them:

| Missing | What happens |
|---|---|
| `UPSTASH_*` | Rate limits use in-memory counters |
| `SENTRY_*` | Error reporting is skipped |
| `RESEND_API_KEY` | Emails are not sent. Preview them at `/api/dev/email-preview` |
| `STRIPE_*` | Checkout fails. Everything else works during the 14-day trial |

To load demo data, set `ALLOW_SEED=1` and open `/api/seed`. The route refuses to run in production.

To test webhooks locally, run `stripe listen --forward-to localhost:3100/api/stripe/webhook` and put the printed secret in `STRIPE_WEBHOOK_SECRET`.

## 4. Mental model in five files

| File | Why it matters |
|---|---|
| `src/middleware.ts` | Every request passes through it: auth gate, CSRF origin check, CSP nonce, global rate limit |
| `src/lib/auth.ts` | `getUserId()` is the first line of nearly every API route. It also enforces the paywall |
| `src/lib/org-context.ts` | `requireOrgContext()` resolves the active org and checks the user's role. This is the tenant boundary |
| `src/lib/db.ts` | `query`, `queryOne` and `withTransaction`, plus password hashing. All SQL is raw and parameterised (ADR 0003) |
| `src/lib/i18n.tsx` | Every UI string in English and Arabic. Never hard-code text |

## 5. Glossary

| Term | Meaning |
|---|---|
| Khutbah / sermon | The Friday (Jumu'ah) sermon. The app calls a sermon record a `sermon` |
| Khatib | The person who delivers the sermon |
| Theme | A main topic for part of a season in the annual plan (`themes`) |
| Sub-topic / sub-bouquet | A group of up to 4 sermons inside a theme (`sub_topics`) |
| Season | One of the 4 parts of the year that themes belong to |
| Occasion / Hijri event | Ramadan, Eid, Muharram and similar, calculated with the Umm al-Qura calendar |
| Context | The active workspace: Personal or one organization. It is stored in a cookie and re-checked on every request |
| Organization | A single mosque, or an institution that has several mosques |
| Assignment | One row in `friday_assignments`: a khatib at a mosque on one Friday |
| Platform admin | Khutba staff, with access to `/admin` |

## 6. Gotchas

- **This is Next 16.** APIs differ from older versions. Check `node_modules/next/dist/docs/` before using a Next API (see `AGENTS.md`). For example, `middleware.ts` is deprecated in favour of `proxy.ts`.
- **Ignore `prisma/`, `Dockerfile` and `start.sh`.** They are left over from the SQLite and Railway era. Schema changes go in `migrations/NNN_*.sql`.
- **Pushing to `main` deploys to production.** Use a branch and a Vercel preview, especially for billing changes.
- **Scope every tenant query** with `user_id` or `organization_id`. Nothing in the database enforces this (no row-level security yet).
- **Migrations are additive only** and are never edited after they ship.
- **There are no automated tests.** Run the manual checklist in [CONTRIBUTING.md](../CONTRIBUTING.md#testing) before merging.

## 7. Good first tasks

These come from known gaps in [security.md](security.md) and the design doc:

- Block `/api/dev/email-preview` in production.
- Add per-email rate limits to signup and forgot-password.
- Write a tenant-isolation test showing that a member of org A cannot read org B's data.
- Add unit tests for sermon auto-allocation and `src/lib/hijri-events.ts`.
- Rename `src/middleware.ts` to `proxy.ts`, then check that rate limiting and CSP still work.
