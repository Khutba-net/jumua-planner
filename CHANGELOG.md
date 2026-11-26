# Changelog

Grouped by release window, newest first. Reconstructed from git history.

## 2026-10-12

- **Added:** granular account deletion (personal data, organization, or everything).
- **Added:** SEO — `robots.ts`, keywords, structured data, favicon metadata.
- **Fixed:** live Stripe checkout 500 (correct `tax_code`, no pinned API version). See [postmortem](docs/postmortems/2026-10-12-stripe-live-checkout-500.md).
- **Removed:** debug error details from checkout responses.
- **Changed:** footer attribution and Arabic translation.

## 2026-10-11

- **Added:** yearly billing option.
- **Added:** platform admin can delete users and organizations; admin-only demo access for client presentations.
- **Added:** Open Graph image.
- **Fixed:** production audit findings (export, dashboard, sermons, middleware, Stripe config).
- **Removed:** auto-checkout from landing page plan selection.

## 2026-10-08

- **Added:** multiple organization memberships per user with a context switcher (migration 008).
- **Changed:** dashboard, sermons and themes follow the active context; account type derived from context.
- **Fixed:** org context cookie validated against membership; sermon theme chosen by scheduled date.

## 2026-10-07

- **Added:** TipTap rich-text editor; flexible dates in the annual plan; Hijri event picker on sermons.
- **Added:** auto-allocation of new sermons (next free Friday, emptiest sub-topic).
- **Changed:** single calendar showing Gregorian and Hijri dates.
- **Fixed:** false conflict detection in the editor; Arabic word wrapping.
- **Removed:** demo login.

## 2026-09-24

- **Added:** Stripe subscriptions for institutions from the admin panel; institution plan card; contact form.
- **Added:** server-side subscription check on all API routes; paywall and resubscribe flow.
- **Security:** hashed tokens, escaped emails, CSP nonces, CSRF check, scrypt, transactions.
- **Removed:** references, translation, word target, theme override and formatting toolbar from the editor.

## 2026-09-16 – 2026-09-22

- **Added:** Stripe billing, notifications, platform admin dashboard, institution management, khatib quotas.
- **Security:** hashed sessions, global rate limiting.

## 2026-09-10 – 2026-09-14

- **Changed:** rebranded JumuaPlanner → Khutba; elastic 4×4×4 planning model.
- **Added:** legal pages, Resend emails, Sentry, versioned migrations, analytics, mosque invites.
- **Changed:** moved hosting to Vercel.

## 2026-09-07 – 2026-09-09

- **Added:** Hijri Events tab, institution accounts, PWA offline support, guided planning wizard.
- **Fixed:** ~25 edge cases from the client's edge-case document.
- **Security:** opaque DB-backed sessions, middleware page protection.

## 2026-08-08 – 2026-08-20

- **Added:** Arabic/RTL support; Organization mode (scheduling, khatib experience).
- **Changed:** landing page redesign; SQLite → PostgreSQL.

## 2026-07-08 – 2026-07-26

- Initial release: sermon editor, themes, calendar, demo seed, Railway deploy.
