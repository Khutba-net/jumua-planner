# 0001. Move from SQLite to Postgres (Neon)

- Status: Accepted
- Date: 2026-08-20 (commit `d20bec2`)

## Context

The first version used SQLite on a Railway volume. This caused repeated production issues: volume permission errors, a build lock that forced `force-dynamic` on every route, and table-recreation migrations that failed on missing columns. SQLite also allows only one writer and cannot be shared across serverless instances.

## Decision

Use PostgreSQL hosted on Neon (serverless Postgres) via the `pg` driver.

## Consequences

- Concurrent writes and many app instances work.
- Enables hosting on Vercel serverless (see 0005).
- Must manage connection counts: pool `max: 5` per instance; use Neon's pooled endpoint at scale.
- Migrations rewritten as versioned SQL files (`migrations/`, runner added 2026-09-10).
- Leftover `prisma/` and `jumua.db*` files remain and should be deleted.

## Alternatives considered

- **Keep SQLite (or Turso/libSQL):** cheapest, but kept us tied to a single volume or a less familiar platform.
- **Supabase:** would bundle auth and storage we didn't need; Neon is plain Postgres.
