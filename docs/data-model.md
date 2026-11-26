# Data Model

Postgres, 16 application tables plus the `_migrations` bookkeeping table. Source of truth: `migrations/001_baseline.sql` … `008_multi_org.sql`.

```mermaid
erDiagram
  users ||--o{ sessions : has
  users ||--|| user_settings : has
  users ||--o{ themes : owns
  themes ||--o{ sub_topics : contains
  themes ||--o{ sermons : groups
  sub_topics ||--o{ sermons : groups
  users ||--o{ sermons : writes
  sermons ||--o{ references_ : cites
  sermons ||--o{ feedback : receives
  organizations ||--o{ org_members : has
  users ||--o{ org_members : joins
  organizations ||--o{ mosques : has
  mosques ||--o{ org_members : staffs
  organizations ||--o{ friday_assignments : schedules
  mosques ||--o{ friday_assignments : at
  org_members ||--o{ friday_assignments : delivers
  users ||--o{ subscriptions : pays
  organizations ||--o{ subscriptions : pays
  users ||--o{ notifications : receives
```

## Tables

| Table | Purpose | Notable columns / constraints |
|---|---|---|
| `users` | Accounts | `email UNIQUE`, `is_platform_admin`, `stripe_customer_id UNIQUE`, legacy `firebase_uid` |
| `user_settings` | Preferences | PK = `user_id`, cascades on user delete |
| `sessions` | Login sessions | `token` stores a **hash**; indexed on token, user, expiry |
| `email_verification_tokens` | Email verification codes | hashed, `used`, `expires_at` |
| `password_reset_tokens` | Reset links | hashed, `used`, `expires_at` |
| `themes` | Annual plan themes per season | `owner_id` (user or org context) |
| `sub_topics` | Sub-bouquets within a theme | cascades with theme |
| `sermons` | Sermon content and scheduling | `scheduled_date`, `status`, type, Hijri event, language |
| `references_` | Sermon citations | UI feature removed 2026-09-24; table kept |
| `feedback` | Reviewer feedback on sermons | cascades with sermon |
| `organizations` | Mosque orgs and institutions | `billing_status`, `custom_price_cents`, `max_khatibs`, `max_mosques`, `stripe_customer_id` |
| `org_members` | User ↔ org membership | role, `mosque_id`, `invite_code UNIQUE`; multiple orgs per user since 008 |
| `mosques` | Mosques in an institution | `admin_user_id`, `invite_code UNIQUE`, `invite_status`, `invite_expires_at` |
| `friday_assignments` | Who preaches where and when | **`UNIQUE(organization_id, mosque_id, friday_date)`** prevents double-booking |
| `subscriptions` | Stripe state | per user or `organization_id`; upserted on `stripe_subscription_id` |
| `notifications` | In-app notifications | type, read flag |

## Migrations

| # | File | Change |
|---|---|---|
| 001 | `baseline.sql` | Core schema and 22 indexes |
| 002 | `stripe_subscriptions.sql` | Subscriptions, Stripe customer ids |
| 003 | `mosque_invites.sql` | Mosque invite code/status/admin |
| 004 | `org_subscriptions.sql` | Org-level subscriptions |
| 005 | `notifications.sql` | Notifications |
| 006 | `platform_admin.sql` | Platform admin flag, org billing fields and quotas |
| 007 | `security_hardening.sql` | Token hashing support and constraints |
| 008 | `multi_org.sql` | Multiple org memberships per user |

**Rules:** migrations are additive (`ADD COLUMN IF NOT EXISTS`), run in order in a transaction by `npm run migrate`, and are never edited after deploy. See [CONTRIBUTING.md](../CONTRIBUTING.md#adding-a-migration).

## Legacy

`prisma/` (schema and two migrations) and local `jumua.db*` files (gitignored) are from the SQLite era before 2026-08-20. Nothing imports them; do not add Prisma migrations. `Dockerfile` and `start.sh` (which still creates `/app/data` for the SQLite file) are from the Railway era (ADR 0005); the Docker image still builds via `output: "standalone"` but is not the production path.
