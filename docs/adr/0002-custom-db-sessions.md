# 0002. Custom opaque, DB-backed, hashed sessions

- Status: Accepted
- Date: 2026-09-07 (`3517414`), hashing added 2026-09-21 (`a266bf7`)

## Context

The project started on Firebase Auth (initial commit). It then used a plain `user_id` cookie, then HMAC-signed stateless tokens (`0bbe37b`). Stateless tokens cannot be revoked before expiry, which matters for logout-everywhere, password changes and removed org members. Multi-org roles also live in our own database, so an external identity provider added a second source of truth.

## Decision

- On login, generate a random opaque token, set it in an httpOnly, Secure, SameSite cookie, and store **only its hash** in `sessions` with an expiry.
- Every request verifies the hash in Postgres (`src/lib/session.ts`).
- Passwords use scrypt (N=32768, r=8, p=2) with per-user salt and `timingSafeEqual`; legacy parameters still verify.
- Password change and account deletion delete all of the user's sessions.
- A daily cron removes expired sessions and used/expired tokens.

## Consequences

- Instant revocation; a DB leak does not expose usable session tokens.
- One DB lookup per request (indexed on `token`).
- We own the security surface: needed several hardening passes (see `security.md`).
- No social login or MFA yet.

## Alternatives considered

- **Firebase Auth / Clerk / Auth0:** less code, but per-user cost and roles split across two systems.
- **NextAuth (Auth.js):** reasonable; rejected mainly because the custom flow already existed and DB sessions are simple.
- **JWT/HMAC stateless tokens:** no DB hit, but no revocation. Used briefly, then replaced.
