# 0005. Host on Vercel instead of Railway + Docker

- Status: Accepted
- Date: 2026-09-12 (`e4d4344`)

## Context

The app ran on Railway from a Dockerfile with SQLite on a volume. Deploys sometimes reused stale layers (a `CACHEBUST` build arg was added) and the volume caused permission problems. Once the database moved to Neon (0001), the app had no local state.

## Decision

Deploy to Vercel. `output: "standalone"` is only used outside Vercel, so the Dockerfile still works for self-hosting. A Vercel cron (`vercel.json`) runs `/api/cron/cleanup` daily at 03:00 UTC, protected by `CRON_SECRET`.

## Consequences

- Push-to-deploy, preview deployments, instant rollback, built-in analytics and cron.
- Serverless limits: function timeouts, no long-running workers, one DB pool per instance.
- Vendor lock-in is small: the Docker path remains.

## Alternatives considered

- **Stay on Railway:** fine with Postgres, but no clear advantage over Vercel for a Next.js app.
- **Fly.io / VPS:** more control, more ops.
