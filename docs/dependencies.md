# Third-Party Dependencies & Licences

**Project:** Jumua Planner (khutba.net)
**Generated:** 2026-11-25

---

## Production Dependencies

These are the direct dependencies used in the production application.

| Package | Version | Licence | Purpose |
|---|---|---|---|
| @react-email/components | 1.0.12 | MIT | Email template components |
| @sentry/nextjs | 10.74.0 | MIT | Error monitoring and tracking |
| @tiptap/extension-text-align | 3.31.4 | MIT | Rich text editor text alignment |
| @tiptap/extension-underline | 3.31.4 | MIT | Rich text editor underline formatting |
| @tiptap/pm | 3.31.4 | MIT | ProseMirror core for rich text editor |
| @tiptap/react | 3.31.4 | MIT | React bindings for TipTap editor |
| @tiptap/starter-kit | 3.31.4 | MIT | TipTap editor base extensions |
| @upstash/ratelimit | 2.0.8 | MIT | API rate limiting |
| @upstash/redis | 1.38.4 | MIT | Redis client for rate limiting |
| @vercel/analytics | 2.0.1 | MIT | Web analytics |
| bcryptjs | 3.0.3 | BSD-3-Clause | Password hashing (legacy compatibility) |
| next | 16.3.4 | MIT | React framework (App Router, SSR, API routes) |
| pg | 8.23.0 | MIT | PostgreSQL database driver |
| react | 19.2.4 | MIT | UI library |
| react-dom | 19.2.4 | MIT | React DOM rendering |
| resend | 6.27.0 | MIT | Transactional email sending |
| stripe | 22.6.2 | MIT | Payment processing SDK |
| zod | 4.4.3 | MIT | Input validation schemas |

## Dev Dependencies

These are used only during development and build. They do not ship in production.

| Package | Version | Licence |
|---|---|---|
| @tailwindcss/postcss | 4.3.2 | MIT |
| @types/bcryptjs | 2.4.6 | MIT |
| @types/node | 20.19.43 | MIT |
| @types/pg | 8.23.1 | MIT |
| @types/react | 19.2.17 | MIT |
| @types/react-dom | 19.2.3 | MIT |
| eslint | 9.39.4 | MIT |
| eslint-config-next | 16.2.10 | MIT |
| tailwindcss | 4.3.2 | MIT |
| typescript | 5.9.3 | Apache-2.0 |

## Licence Summary

| Licence | Count |
|---|---|
| MIT | 27 |
| Apache-2.0 | 1 |
| BSD-3-Clause | 1 |

All direct dependencies use **permissive open-source licences**. No copyleft (GPL/AGPL) licences are present. All licences permit commercial use, modification, and distribution.

## Paid Services & Subscriptions

These third-party services require active accounts/subscriptions:

| Service | Purpose | Billing | Required |
|---|---|---|---|
| **Vercel** | Hosting and deployment | Pro plan ($20/mo) for private org repos | Yes |
| **Neon** | PostgreSQL database | Free tier available; paid for higher usage | Yes |
| **Stripe** | Payment processing | Per-transaction fees (2.9% + $0.30) | Yes |
| **Resend** | Transactional email | Free tier (100 emails/day); paid for more | Yes |
| **Upstash** | Redis for rate limiting | Free tier (10K requests/day); paid for more | Yes |
| **Sentry** | Error monitoring | Free tier (5K errors/mo); paid for more | Recommended |
| **Google Fonts** | Web fonts (Material Symbols) | Free | Yes |

## Notes

- The domain **khutba.net** requires annual renewal with the registrar.
- Stripe requires a verified business account for live payments.
- Resend requires a verified sending domain matching `EMAIL_FROM`.
- If any paid service subscription lapses, the affected feature degrades gracefully (e.g., rate limiting falls back to in-memory if Upstash is unavailable).
