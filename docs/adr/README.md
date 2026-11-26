# Architecture Decision Records

One file per significant decision. Never rewrite an accepted ADR; supersede it with a new one.

| # | Decision | Status | Date |
|---|---|---|---|
| [0001](0001-postgres-over-sqlite.md) | Move from SQLite to Postgres (Neon) | Accepted | 2026-08-20 |
| [0002](0002-custom-db-sessions.md) | Custom opaque, DB-backed, hashed sessions | Accepted | 2026-09-07 (hashing 2026-09-21) |
| [0003](0003-raw-sql-no-orm.md) | Raw SQL with `pg`, no ORM | Accepted | 2026-07-24 |
| [0004](0004-shared-schema-multi-tenancy.md) | Shared-schema multi-tenancy with org context cookie | Accepted | 2026-10-08 |
| [0005](0005-vercel-hosting.md) | Host on Vercel instead of Railway/Docker | Accepted | 2026-09-12 |
| [0006](0006-tiptap-editor.md) | TipTap rich-text editor | Accepted | 2026-10-07 |

Template:

```markdown
# NNNN. Title
- Status: Proposed | Accepted | Superseded by NNNN
- Date: YYYY-MM-DD
## Context
## Decision
## Consequences
## Alternatives considered
```
