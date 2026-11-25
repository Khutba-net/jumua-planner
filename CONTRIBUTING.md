# Contributing

## Setup

```bash
npm install
cp .env.example .env     # fill in Neon, Resend, Stripe (test keys), Upstash, Sentry
npm run migrate
npm run dev -- --port 3100   # links in emails default to :3100
```

Optional demo data: set `ALLOW_SEED=1` locally and open `/api/seed` (refused in production).

## Branches and commits

- Branch from `main`: `feat/…`, `fix/…`, `chore/…`, `docs/…`.
- Conventional commit messages: `feat: add yearly billing`, `fix: validate org membership before setting context cookie`.
- Pushing to `main` deploys to production on Vercel. Use a branch + preview deployment for anything risky, especially billing.
- Don't commit debug output in API responses. Log to Sentry instead.

## Code conventions

- **API routes:** call `getUserId()` first (or `requirePlatformAdmin()`), then `requireOrgContext(userId, roles)` for org data. Wrap the handler body in `try { … } catch (e) { return handleApiError(e) }`.
- **SQL:** always parameterised (`$1`). Every query on tenant data must filter by `user_id` or `organization_id`.
- **Multi-step writes:** use `withTransaction`.
- **Validation:** add a zod schema to `src/lib/validations.ts` for every request body.
- **Text:** never hard-code UI strings. Add EN and AR keys to `src/lib/i18n.tsx` and check RTL layout.
- **Email:** add a sender to `src/lib/email.ts` and a preview to `/api/dev/email-preview`; escape user content.

## Adding a migration

1. Create `migrations/NNN_short_name.sql` with the next number.
2. Additive only: `CREATE TABLE IF NOT EXISTS`, `ADD COLUMN IF NOT EXISTS`, new indexes. No drops or renames in the same release as the code change.
3. Run `npm run migrate` locally, then against production before deploying code that needs it.
4. Never edit a migration that has run in production.
5. Update [docs/data-model.md](docs/data-model.md).

## Testing

There is no automated suite yet. Before merging, manually check:

- [ ] Personal flow: signup → verify → create theme → create sermon → calendar.
- [ ] Org flow: invite khatib → accept → assign Friday → submit → approve.
- [ ] Billing (test mode): checkout → webhook → paywall gone → portal cancel.
- [ ] Arabic: switch language, check RTL and editor wrapping.

Planned:

- Playwright end-to-end tests for the flows above.
- Unit tests for sermon auto-allocation and `hijri-events.ts`.
- `stripe listen` + `stripe trigger` for webhook tests.
- Tenant isolation tests (org A cannot read org B).

## Docs

Update the relevant file in `docs/` with any change to architecture, schema, API, security or operations. Record significant decisions as a new ADR in `docs/adr/`.
