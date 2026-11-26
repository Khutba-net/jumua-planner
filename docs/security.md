# Security and Threat Model

To report a vulnerability, email the maintainer privately. Do not open a public issue.

## Assets

User accounts and sessions; sermon content (unpublished, sometimes sensitive); org membership and roles; billing state; admin access.

## Trust boundaries

Browser ↔ Next.js (middleware) ↔ Postgres; Stripe → webhook; Vercel Cron → cleanup endpoint.

## Threats and mitigations

| Threat | Mitigation | Where |
|---|---|---|
| Stolen DB leaks sessions | Only token hashes are stored | `src/lib/session.ts`, migration 007 |
| Password cracking | scrypt N=32768, r=8, p=2, per-user salt, constant-time compare | `src/lib/db.ts` |
| Brute-force login | 5/min per IP, 10/hour per email (Upstash) | `api/auth/login` |
| Reset/verify token theft | Tokens hashed, single-use, expiring, cleaned daily | auth routes, `cron/cleanup` |
| Session not revoked | DB sessions; all deleted on password reset/change and account deletion | ADR 0002 |
| CSRF | `Origin` host must equal `Host` on mutating requests; SameSite cookies | `src/middleware.ts` |
| XSS | CSP with per-request nonce; escaped user content in emails; earlier XSS fixed (`74ad2d4`) | `src/middleware.ts`, `src/lib/email.ts` |
| SQL injection | Parameterised queries only; zod validation | `src/lib/db.ts`, `src/lib/validations.ts` |
| Cross-tenant access | Org context re-validated against `org_members` per request; queries scoped by org id | `src/lib/org-context.ts`, ADR 0004 |
| Privilege escalation in org | Role checks via `requireOrgContext(userId, roles)`; admins can't remove last admin | org routes |
| Paywall bypass | Subscription checked server-side on every API route | `src/lib/auth.ts` |
| Forged Stripe webhook | Signature verified with `STRIPE_WEBHOOK_SECRET` | `api/stripe/webhook` |
| Duplicate webhook delivery | `ON CONFLICT (stripe_subscription_id)` upserts | `api/stripe/webhook` |
| Cron abuse | `Bearer $CRON_SECRET` required | `api/cron/cleanup` |
| Seed data in prod | `/api/seed` refuses in production or without `ALLOW_SEED` | `api/seed` |
| Abuse / scraping | 200 req/min per IP global limit | `src/middleware.ts` |
| Info leak in errors | Generic error responses; debug detail removed 2026-10-12 | `src/lib/api-utils.ts` |

## Known gaps

- [ ] `/api/dev/email-preview` has no production guard (needs only a session). Gate it on `NODE_ENV !== "production"`.
- [ ] Tenant isolation relies on each query's `WHERE`; consider Postgres row-level security.
- [ ] No MFA and no social login.
- [ ] Rate limits fall back to per-instance memory if Redis is down.
- [ ] No automated security tests; add tests that a member of org A cannot read org B.
- [ ] Secret rotation procedure is manual (see runbook).
- [ ] Signup and password-reset limits are per IP only; add per-email limits like login has.

## Hardening history

| Date | Change | Commit |
|---|---|---|
| 2026-08-12 | Auth/authorization checks, validation, security headers | `be0b3e1` |
| 2026-09-07 | HMAC sessions → opaque DB sessions; XSS fixes; seed locked | `0bbe37b`, `3517414`, `74ad2d4` |
| 2026-09-08 | Password reset, admin guard, session revocation, strong validation | `3d7c819` |
| 2026-09-17 | Production audit: security, accessibility, SEO | `cfedc8b`, `10e4428` |
| 2026-09-21 | Hashed sessions, global rate limiting, demo user removed | `a266bf7` |
| 2026-09-24 | Hashed tokens, escaped emails, CSP nonces, Redis rate limit; CSRF; scrypt; transactions | `52d02fe`, `0573718` |
| 2026-10-08 | Org context cookie validated against membership | `caa9af2` |
| 2026-10-11 | Production audit fixes | `f31291f` |
