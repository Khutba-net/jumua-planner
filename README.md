# Khutba

A production SaaS platform for mosque sermon (khutbah) planning — helping imams and institutions organize coherent, year-long sermon series.

**Live at [khutba.net](https://khutba.net)**

## Features

- **Annual Sermon Planning** — 4-season framework with elastic theme allocation, occasion interleaving, and guided planning wizard
- **Multi-Mosque Institutions** — 3-tier hierarchy (institution > mosque > khatib) with cross-mosque scheduling and theme overrides
- **Khatib Management** — Assignment, swap workflows, temporary coverage, bulk reassignment, and retirement handling
- **Sermon Approval Pipeline** — Submit, review, approve/revise workflow with email notifications
- **Bilingual (EN/AR)** — 1,170+ i18n keys across English and Arabic with RTL support
- **Offline PWA** — Service worker with offline fallback for uninterrupted access
- **Email Notifications** — 11 transactional email templates (verification, password reset, invitation, reminders, assignments, approvals)
- **Stripe Billing** — Subscription plans (Personal / Team / Institution) with 14-day trial

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router, standalone output outside Vercel) |
| Language | TypeScript |
| Database | PostgreSQL (Neon serverless) |
| Auth | Session-based with email verification, password reset, RBAC |
| Email | Resend |
| Payments | Stripe |
| Monitoring | Sentry (client + server + edge) |
| Rate Limiting | Upstash Redis (with in-memory fallback) |
| Analytics | Vercel Analytics |
| Deployment | Vercel (Docker image kept as a fallback) |
| Styling | Tailwind CSS |

## Project Stats

- **17,000+ lines** of production TypeScript
- **49 API route files (78 method handlers)** across auth, sermons, scheduling, org management, billing
- **24 pages** with full bilingual support
- **16 database tables** with 22+ indexes
- **Versioned migration system** with transaction-wrapped rollouts

## Quick Start

```bash
# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env with your Neon, Resend, Stripe, and Sentry credentials

# Run database migrations
npm run migrate

# Start development server
npm run dev -- --port 3100
```

Open [http://localhost:3100](http://localhost:3100). For demo data, set `ALLOW_SEED=1` locally and open `/api/seed`.

## Documentation

| Doc | What's in it |
|-----|--------------|
| [Onboarding](docs/onboarding.md) | Start here: setup, reading order, glossary, first-week tasks |
| [Design doc](docs/design-doc.md) | Problem, goals, design, alternatives, open questions |
| [Architecture](docs/architecture.md) | System diagram, request flow, code layout, scaling |
| [Data model](docs/data-model.md) | Tables, ER diagram, migrations |
| [API reference](docs/api.md) | Every endpoint, auth and conventions |
| [Security](docs/security.md) | Threat model, mitigations, known gaps |
| [Runbook](docs/runbook.md) | Incident response, rollback, routine ops |
| [ADRs](docs/adr/) | Architecture decision records |
| [Postmortems](docs/postmortems/) | Incident write-ups |
| [Contributing](CONTRIBUTING.md) | Setup, conventions, migrations, testing |
| [Changelog](CHANGELOG.md) | Release history |

## Docker

```bash
docker build -t khutba .
docker run -p 3000:3000 \
  -e DATABASE_URL="your-neon-connection-string" \
  -e RESEND_API_KEY="your-key" \
  khutba
```

## Architecture

```
src/
  app/
    (app)/          # Authenticated app pages
      dashboard/    # Personal dashboard with day-aware messaging
      sermons/      # Sermon list, editor, approval workflow
      themes/       # Annual theme planning with 4-season model
      calendar/     # Friday schedule calendar view
      org/          # Organization management
        khatibs/    # Khatib roster and profiles
        mosques/    # Multi-mosque management (institutions)
        schedule/   # Per-mosque scheduling
    auth/           # Login, signup, verification, password reset
    api/            # 49 route files
  lib/
    db.ts           # PostgreSQL connection pool + migrations
    email.ts        # Resend email service (11 senders)
    logger.ts       # Structured JSON logging
    rate-limit.ts   # Upstash Redis + in-memory fallback
    i18n.tsx        # EN/AR dictionary + RTL
migrations/         # Versioned SQL migration files
```

## License

Proprietary. All rights reserved.
