# Runbook

What to do when something breaks in production (khutba.net on Vercel).

## Where to look

| What | Where |
|---|---|
| Errors and stack traces | Sentry project (`SENTRY_ORG` / `SENTRY_PROJECT`) |
| Function logs | Vercel → Project → Logs (structured JSON from `src/lib/logger.ts`) |
| Deploys and rollbacks | Vercel → Deployments |
| Database | Neon console (branches, metrics, SQL editor) |
| Payments and webhooks | Stripe Dashboard → Developers → Webhooks / Events |
| Email delivery | Resend dashboard → Emails |
| Rate limiter | Upstash console |

## Rollback

1. Vercel → Deployments → last good deployment → **Promote to Production**.
2. Migrations are additive, so the old code runs on the new schema. Do not drop columns to "undo" a migration.

## Incidents

### Site down or all API calls 500

1. Check Sentry for a new error and Vercel for a failed build.
2. Check Neon status and connection count. "Too many connections" → switch `DATABASE_URL` to Neon's **pooled** connection string and redeploy.
3. If a recent deploy caused it, roll back (above).

### Users paid but still see the paywall

1. Stripe → Webhooks → check recent deliveries to `/api/stripe/webhook` for failures.
2. If failing with 400, check `STRIPE_WEBHOOK_SECRET` matches the endpoint's signing secret.
3. Fix, then **Resend** the failed events from Stripe. Upserts are idempotent, so resending is safe.
4. Confirm the user's row in `subscriptions` shows `active` or `trialing`.

### Checkout returns 500

1. Check Sentry/Vercel logs for the Stripe error code.
2. Known cause: Managed Payments needs `tax_code` on `product_data` (see [postmortem](postmortems/2026-10-12-stripe-live-checkout-500.md)).
3. Check `STRIPE_PRICE_*` env vars and that live keys are set in production.

### Emails not arriving

1. Resend dashboard: bounced, blocked, or not sent?
2. Check `RESEND_API_KEY`, `EMAIL_FROM`, and the sending domain's DNS (SPF/DKIM).
3. Invites can be resent from the Khatibs / Mosques pages.

### 429 Too Many Requests for normal users

1. Check Upstash is reachable. If not, limits are per-instance in memory.
2. Limits live in `src/middleware.ts` (`API_GLOBAL_LIMIT = 200`/min) and `api/auth/login`.

### Sessions or tokens piling up

1. Check the Vercel cron for `/api/cron/cleanup` ran (Vercel → Cron Jobs).
2. Run manually: `curl -H "Authorization: Bearer $CRON_SECRET" https://khutba.net/api/cron/cleanup`.

## Routine tasks

### Run migrations

```bash
DATABASE_URL=<prod url> npm run migrate
```

Run before (or as part of) deploying code that needs the new schema. Take a Neon branch snapshot first.

### Rotate a secret

1. Create the new key at the provider (Stripe, Resend, Upstash, Neon password).
2. Update it in Vercel → Settings → Environment Variables (Production).
3. Redeploy. Then revoke the old key.
4. Sessions are opaque DB tokens, so no signing secret needs rotating. To log everyone out, `DELETE FROM sessions;`.

### Give an institution custom billing

Platform admin → Institutions → set price, quotas (`max_khatibs`, `max_mosques`) → **Create Stripe subscription**.

### Restore data

Neon keeps point-in-time history. Create a branch at a time before the incident, copy the needed rows back, then delete the branch.

## Environment variables

See `.env.example`. Required in production: `DATABASE_URL`, `NEXT_PUBLIC_APP_URL`, `RESEND_API_KEY`, `EMAIL_FROM`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_INDIVIDUAL_MONTHLY`, `STRIPE_PRICE_INDIVIDUAL_YEARLY`, `STRIPE_PRICE_ORG_MONTHLY`, `STRIPE_PRICE_ORG_YEARLY`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN`, `CRON_SECRET`. Never set `ALLOW_SEED` in production.
