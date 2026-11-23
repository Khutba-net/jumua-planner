# 0003. Raw SQL with `pg`, no ORM

- Status: Accepted
- Date: 2026-07-24 (Prisma removed in `c78ac31`)

## Context

The initial setup included Prisma. On serverless, Prisma's engine adds bundle size and cold-start time, and the generated client got in the way during the SQLite → Postgres move.

## Decision

Use the `pg` driver directly with small helpers in `src/lib/db.ts`: `query`, `queryOne`, `exec`, `withTransaction`. All queries are parameterised (`$1, $2`). Input is validated with zod before it reaches SQL.

## Consequences

- Full control over SQL (upserts with `ON CONFLICT`, multi-row updates).
- No generated types: row types are declared by hand and can drift from the schema.
- Tenant scoping (`WHERE organization_id = $1`) must be remembered in every query; see 0004.
- Our own migration runner instead of Prisma Migrate.

## Alternatives considered

- **Prisma:** best developer experience, heavier on serverless.
- **Drizzle / Kysely:** typed and light; a good future option if type drift becomes a problem.
