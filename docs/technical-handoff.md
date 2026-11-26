# Technical Handoff Guide

## Prerequisites

- Node.js 20+
- PostgreSQL database (Neon recommended for production)
- Stripe account
- Resend account (for transactional email)
- Upstash Redis account (for rate limiting)
- Sentry account (for error monitoring)
- Vercel account (for hosting)

## Repository

```
git clone git@github.com:Khutba-net/jumua-planner.git
cd jumua-planner
npm install
```

## Environment Variables

Copy `.env.example` to `.env` and fill in all values:

| Variable | Purpose | Where to get it |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection string | Neon dashboard > Connection Details |
| `NEXT_PUBLIC_APP_URL` | Public app URL | Your domain (e.g. `https://khutba.net`) |
| `RESEND_API_KEY` | Email sending | Resend dashboard > API Keys |
| `EMAIL_FROM` | Sender address | Must match a verified domain in Resend |
| `STRIPE_SECRET_KEY` | Stripe API key | Stripe dashboard > Developers > API Keys |
| `STRIPE_WEBHOOK_SECRET` | Webhook signature verification | Stripe dashboard > Webhooks > Signing secret |
| `STRIPE_PRICE_INDIVIDUAL_MONTHLY` | Individual monthly price ID | Stripe dashboard > Products |
| `STRIPE_PRICE_INDIVIDUAL_YEARLY` | Individual yearly price ID | Stripe dashboard > Products |
| `STRIPE_PRICE_ORG_MONTHLY` | Organization monthly price ID | Stripe dashboard > Products |
| `STRIPE_PRICE_ORG_YEARLY` | Organization yearly price ID | Stripe dashboard > Products |
| `UPSTASH_REDIS_REST_URL` | Redis endpoint | Upstash console > Database > REST API |
| `UPSTASH_REDIS_REST_TOKEN` | Redis auth token | Upstash console > Database > REST API |
| `SENTRY_DSN` | Server-side error tracking | Sentry > Project Settings > Client Keys |
| `NEXT_PUBLIC_SENTRY_DSN` | Client-side error tracking | Same as above |
| `SENTRY_ORG` | Sentry organization slug | Sentry > Organization Settings |
| `SENTRY_PROJECT` | Sentry project slug | Sentry > Project Settings |
| `CRON_SECRET` | Protects the cron cleanup endpoint | Generate a random string |

## Local Development

```powershell
# Start the dev server (port 3100 by default)
npm run dev
```

The app auto-runs database migrations on first connection. No manual migration step needed.

## Database

### Provider
PostgreSQL hosted on **Neon** (serverless). Connection pooling and SSL are handled automatically.

### Migrations
Migrations live in the `migrations/` directory (001 through 008). They run automatically on app startup via `src/lib/migrate.ts`. The migration runner tracks applied migrations in a `_migrations` table and applies any new ones in order.

| Migration | Purpose |
|---|---|
| `001_baseline.sql` | Core tables: users, organizations, mosques, sermons, themes, sub_topics, feedback, references |
| `002_stripe_subscriptions.sql` | Subscription and Stripe customer tracking |
| `003_mosque_invites.sql` | Mosque-specific invite codes |
| `004_org_subscriptions.sql` | Organization-level subscriptions |
| `005_notifications.sql` | In-app notification system |
| `006_platform_admin.sql` | Platform admin role and institution billing fields |
| `007_security_hardening.sql` | Security improvements |
| `008_multi_org.sql` | Multi-organization support refinements |

### Connection Config
- Pool size: 5 connections max
- Connection timeout: 5 seconds
- Idle timeout: 30 seconds
- Statement timeout: 30 seconds
- SSL: required in production

### Backups
Neon provides automatic point-in-time recovery. For manual backups:
```powershell
pg_dump $DATABASE_URL > backup.sql
```

## Authentication

Custom session-based auth (no third-party auth provider):
- Passwords hashed with scrypt (N=32768, r=8, p=2)
- Sessions are 64-byte random tokens stored in `sessions` table
- Session token set as HTTP-only cookie named `session`
- Middleware checks the cookie on every protected route
- Email verification required after signup
- Password reset via time-limited tokens

## Stripe Integration

### Products & Prices
Create these in your Stripe dashboard:
1. **Individual Plan** — monthly ($10) and yearly ($108) prices
2. **Organization Plan** — monthly ($50) and yearly ($540) prices
3. **Institution Plan** — custom pricing created per-institution via admin panel

### Webhook
Set up a webhook in Stripe pointing to `https://khutba.net/api/stripe/webhook` with these events:
- `checkout.session.completed`
- `customer.subscription.created`
- `customer.subscription.updated`
- `customer.subscription.deleted`
- `invoice.paid`
- `invoice.payment_failed`

### Customer Portal
Enable the Stripe Customer Portal for self-service subscription management. Users access it via Settings > Subscription > Manage.

## Email (Resend)

Transactional emails sent via Resend:
- **Email verification** — sent on signup
- **Password reset** — sent on forgot-password request
- **Notifications** — optional email digests

Sender domain must be verified in Resend. The `EMAIL_FROM` variable must use that domain.

## Deployment

### Vercel (Primary)

The repo is connected to Vercel for automatic deployments from the `main` branch.

1. Import the repo in Vercel
2. Set all environment variables in Vercel > Project Settings > Environment Variables
3. Deploy — Vercel detects Next.js automatically

The `vercel.json` configures a daily cron job at 03:00 UTC for session cleanup.

### Docker (Alternative)

```powershell
docker build -t jumua-planner .
docker run -p 3000:3000 --env-file .env jumua-planner
```

The Dockerfile produces a standalone Next.js build on Node 20 Alpine. Migrations are copied into the image and run on startup.

## Project Structure

```
jumua-planner/
├── migrations/           # SQL migration files (001-008)
├── public/               # Static assets
├── docs/                 # Project documentation
├── src/
│   ├── app/
│   │   ├── (app)/        # Authenticated app routes
│   │   │   ├── admin/    # Platform admin panel
│   │   │   ├── calendar/ # Calendar view
│   │   │   ├── dashboard/# Personal dashboard
│   │   │   ├── org/      # Organization features (dashboard, khatibs, mosques, schedule)
│   │   │   ├── resources/# Resources page
│   │   │   ├── sermons/  # Sermon list and editor
│   │   │   ├── settings/ # User settings
│   │   │   └── themes/   # Theme management
│   │   ├── api/          # API routes
│   │   │   ├── admin/    # Admin endpoints (institutions, stats, users)
│   │   │   ├── auth/     # Auth endpoints (login, signup, verify, reset)
│   │   │   ├── cron/     # Scheduled cleanup
│   │   │   ├── org/      # Org endpoints (members, mosques, schedule, dashboard)
│   │   │   ├── sermons/  # Sermon CRUD + duplicate, feedback, references
│   │   │   ├── stripe/   # Checkout, portal, subscription, webhook
│   │   │   └── themes/   # Theme CRUD + import
│   │   ├── auth/         # Auth pages (login, signup, verify, reset)
│   │   ├── components/   # Shared UI components
│   │   ├── invite/       # Org invite acceptance page
│   │   ├── mosque-invite/# Mosque invite acceptance page
│   │   ├── privacy/      # Privacy policy
│   │   ├── setup/        # Initial account setup
│   │   └── terms/        # Terms of service
│   ├── components/       # Non-app components (RichEditor)
│   └── lib/              # Core libraries
│       ├── admin.ts      # Platform admin access control
│       ├── api-utils.ts  # API response helpers
│       ├── auth.ts       # Auth + subscription check
│       ├── db.ts         # Database pool, queries, password hashing
│       ├── email.ts      # Resend email templates
│       ├── hijri-events.ts # Hijri calendar event calculations
│       ├── i18n.tsx      # Bilingual (EN/AR) translation system
│       ├── logger.ts     # Structured logging
│       ├── migrate.ts    # Auto-migration runner
│       ├── notifications.ts # Notification helpers
│       ├── org-context.ts# Organization context resolution
│       ├── rate-limit.ts # Rate limiting utilities
│       ├── session.ts    # Session management
│       ├── stripe.ts     # Stripe client, plans, customer management
│       ├── subscription.ts # Subscription status resolution
│       └── validations.ts# Zod validation schemas
├── .env.example          # Environment variable template
├── Dockerfile            # Docker build
├── vercel.json           # Vercel cron config
└── package.json
```

## Monitoring & Maintenance

### Sentry
Errors are tracked in Sentry with the `@sentry/nextjs` integration. Check the Sentry dashboard for:
- Unhandled exceptions
- API errors
- Client-side errors

### Vercel Analytics
Page views and web vitals are tracked via `@vercel/analytics`.

### Logs
Server-side logging uses `src/lib/logger.ts`. In Vercel, check **Functions > Logs** for runtime logs.

### Cron Jobs
One cron job runs daily at 03:00 UTC (`/api/cron/cleanup`) to clean up expired sessions and tokens. Protected by `CRON_SECRET`.

## Common Operations

### Making a User a Platform Admin
```sql
UPDATE users SET is_platform_admin = 1 WHERE email = 'admin@example.com';
```

### Checking Subscription Status
```sql
SELECT u.email, s.plan, s.status, s.current_period_end
FROM subscriptions s JOIN users u ON u.id = s.user_id
ORDER BY s.created_at DESC;
```

### Viewing Organization Members
```sql
SELECT o.name as org, u.name, u.email, om.role, om.status
FROM org_members om
JOIN users u ON u.id = om.user_id
JOIN organizations o ON o.id = om.organization_id
ORDER BY o.name, om.role;
```
