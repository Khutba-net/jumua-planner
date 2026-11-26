# Schedule A — Technical Specifications

**Project:** Jumua Planner (Khutbah Planning Platform)
**Domain:** khutba.net
**Repository:** github.com/Khutba-net/jumua-planner (private)

---

## 1. Project Overview

Jumua Planner is a bilingual (English/Arabic) web-based sermon planning and management platform for khatibs (sermon speakers), Islamic organizations, and institutions. The platform enables users to plan, write, schedule, track, and manage Friday sermons (khutab) across mosques with support for themes, references, feedback, and calendar views.

## 2. Technology Stack

| Component | Technology | Version |
|---|---|---|
| Framework | Next.js (App Router) | 16.x |
| Language | TypeScript | 5.x |
| Database | PostgreSQL (Neon) | — |
| ORM / Query | Raw SQL via `pg` driver | 8.x |
| Styling | Tailwind CSS | 4.x |
| Payments | Stripe (Checkout, Subscriptions, Customer Portal, Webhooks) | 22.x |
| Email | Resend | 6.x |
| Rich Text Editor | TipTap (with underline, text-align extensions) | 3.x |
| Rate Limiting | Upstash Redis | — |
| Error Monitoring | Sentry | 10.x |
| Analytics | Vercel Analytics | 2.x |
| Hosting | Vercel (primary), Docker (alternative) | — |
| Internationalization | Custom i18n (EN/AR) with RTL support | — |

## 3. Architecture

- **Rendering:** Server-side rendered + client-side React components via Next.js App Router
- **Database:** PostgreSQL hosted on Neon with SSL in production; auto-migrations on startup from `migrations/` directory
- **Authentication:** Custom session-based auth (64-byte token in HTTP-only cookie), scrypt password hashing (N=32768, r=8, p=2)
- **Middleware:** Next.js edge middleware handling route protection, CSRF origin checking, rate limiting, CSP nonce generation, and security headers
- **Deployment:** Vercel (primary) with Docker support (standalone output)

## 4. Feature Specifications by Phase

### Phase 1 — Individual Users

| Feature | Description | Status |
|---|---|---|
| User Authentication | Email/password signup, login, logout, email verification, forgot/reset password, password strength indicator | Complete |
| Sermon Management | Full CRUD for sermons with title, content (rich text), outline, status (draft/ready/delivered/archived), scheduled date, delivered date, duration, notes, type (friday/eid/talk/other) | Complete |
| Sermon Duplication | Clone an existing sermon as a new draft | Complete |
| Sermon References | Attach references (Quran, hadith, book, article, video) with title, source, URL, content | Complete |
| Sermon Feedback | Record rating, comment, and attendance per sermon | Complete |
| Themes & Sub-topics | Monthly themes with color coding; sub-topics per week that link to sermons | Complete |
| Theme Import | Bulk import themes from structured data | Complete |
| Calendar View | Visual calendar showing scheduled sermons and Islamic events (Hijri calendar integration) | Complete |
| Personal Dashboard | Stats (total/draft/ready/delivered/word count), this Friday's sermon, upcoming sermons, backlog, recent activity, Islamic seasons | Complete |
| Rich Text Editor | TipTap-based editor with formatting (bold, italic, underline, headings, lists, blockquote, text alignment) | Complete |
| Export | Export sermon data | Complete |
| User Settings | Profile (name, email, bio, phone, avatar upload), language preference, theme mode, editor font size, email notification preferences | Complete |
| Notifications | In-app notification system with read/unread state | Complete |
| Bilingual UI | Full English/Arabic support with RTL layout switching | Complete |
| Subscription Billing | Stripe-integrated individual plans (monthly $10/yearly $108) with checkout, customer portal, webhook handling | Complete |
| Contact Form | Public contact form | Complete |
| Legal Pages | Privacy policy and terms of service pages | Complete |
| SEO | OpenGraph images, structured data (JSON-LD), robots.txt, web manifest, favicons | Complete |
| Error Handling | Global error boundaries, custom 404 page, Sentry error tracking | Complete |
| Email System | Transactional emails via Resend (verification, password reset, notifications) with branded HTML templates | Complete |

### Phase 2 — Organizations

| Feature | Description | Status |
|---|---|---|
| Organization Model | Organizations with name, type, address, city, country, website, phone, description | Complete |
| Organization Dashboard | Org-level overview with member and mosque stats | Complete |
| Member Management | Invite members via unique invite codes, assign roles (admin/khatib/viewer), remove members, view member sermon activity | Complete |
| Mosque Management | CRUD for mosques (name, address, city, country, capacity), attach/detach from organization, mosque-specific invite codes | Complete |
| Scheduling | Organization-level schedule view for coordinating sermon assignments across mosques and khatibs | Complete |
| Organization Themes | Org-scoped themes shared across all members | Complete |
| Leave Organization | Members can leave an organization voluntarily | Complete |
| Organization Billing | Stripe subscriptions at the org level (monthly $50/yearly $540), members inherit org subscription status | Complete |
| Member Deactivation | Deactivated members are logged out and blocked from accessing the platform | Complete |

### Phase 3 — Institutions

| Feature | Description | Status |
|---|---|---|
| Institution Type | Organizations can be typed as "institution" with elevated admin capabilities | Complete |
| Platform Admin Role | `is_platform_admin` flag grants access to the admin panel; enforced server-side | Complete |
| Admin Dashboard | Three-tab admin panel: Overview (stats), Organizations (management), Users (management) | Complete |
| Platform Stats | Total users, orgs, sermons, mosques; signups this week, active authors this week; breakdowns by plan, org type, sermon status, subscription status | Complete |
| Organization Management | View all organizations with type/billing badges, drill into detail (mosques, members, quotas), edit settings | Complete |
| Quota Enforcement | Configurable max mosques and max khatibs per organization | Complete |
| Custom Pricing | Per-organization custom price (cents/month) for institutions | Complete |
| Billing Status Management | Admin can set billing status (none/trial/active/invoice_sent/past_due/cancelled) with auto subscription row creation | Complete |
| Stripe Invoice Billing | Admin can create Stripe subscriptions with `collection_method: send_invoice` and 30-day payment terms | Complete |
| User Management | View all users, delete users, grant demo access with configurable duration | Complete |
| Organization Deletion | Full cascade delete (assignments, members, mosques, subscriptions, notifications, reset users to individual) | Complete |

## 5. Security Specifications

| Control | Implementation |
|---|---|
| Authentication | Session-based with 64-byte random tokens, HTTP-only cookies |
| Password Hashing | scrypt (N=32768, r=8, p=2, 64-byte key) with 16-byte random salt |
| CSRF Protection | Origin header validation on mutating API requests |
| Rate Limiting | Upstash Redis with in-memory fallback; 200 req/min global API, 3 req/min Stripe checkout |
| Security Headers | CSP with nonce, X-Content-Type-Options, X-Frame-Options: DENY, X-XSS-Protection, Referrer-Policy, Permissions-Policy, HSTS (production) |
| Input Validation | Zod schemas on API inputs |
| SQL Injection | Parameterized queries throughout |
| Session Cleanup | Automated daily cron job (`/api/cron/cleanup`) at 03:00 UTC |

## 6. Subscription Plans

| Plan | Monthly | Yearly | Billing |
|---|---|---|---|
| Individual | $10.00 USD | $108.00 USD ($9/mo) | Self-service via Stripe Checkout |
| Organization | $50.00 USD | $540.00 USD ($45/mo) | Self-service via Stripe Checkout |
| Institution | Custom pricing | Custom pricing | Invoice-based via admin panel (net-30) |

## 7. Database Schema

8 migration files (`migrations/001` through `migrations/008`) defining:

- **users** — accounts with auth, profile, org membership, Stripe customer linkage
- **organizations** — orgs/institutions with quotas, billing, Stripe customer linkage
- **mosques** — physical locations linked to organizations
- **sermons** — sermon content with status workflow, scheduling, authorship
- **themes** — monthly themes (org-scoped or personal) with sub-topics
- **sub_topics** — weekly sub-topics within themes
- **feedback** — sermon ratings, comments, attendance
- **references_** — sermon references (Quran, hadith, etc.)
- **subscriptions** — Stripe subscription records (individual + org)
- **sessions** — auth sessions
- **email_verification_tokens** — email verification flow
- **password_reset_tokens** — password reset flow
- **user_settings** — per-user preferences
- **notifications** — in-app notifications
- **org_members** — organization membership with roles and status
- **friday_assignments** — mosque/khatib scheduling
- **mosques** (mosque invites handled via `/api/mosque-invite/`)

## 8. Deployment

- **Primary:** Vercel with automatic deployments from `main` branch
- **Alternative:** Docker (Node 20 Alpine, standalone Next.js output)
- **Database:** Neon PostgreSQL with SSL
- **Cron:** Vercel Cron for daily session cleanup at 03:00 UTC
- **Domain:** khutba.net
