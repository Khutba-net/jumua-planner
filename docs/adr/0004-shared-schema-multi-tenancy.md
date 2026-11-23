# 0004. Shared-schema multi-tenancy with an org context cookie

- Status: Accepted
- Date: 2026-10-08 (`f60acac`, `caa9af2`, `52c1ad4`)

## Context

Originally a user had one `account_type` (individual, organization, institution) and at most one org. Real khatibs preach at several mosques, and admins wanted a personal space too. Storing the account type on the user also caused bugs when switching (`26e0881`, `b4c7e45`).

## Decision

- All tenants share one schema. Rows are scoped by `user_id` or `organization_id`.
- `org_members` allows many orgs per user (migration 008).
- The UI switcher sets an org-context cookie. `/api/context` only sets it after confirming membership, and `getOrgContext()` re-checks membership on every request.
- The effective account type is derived from the active context (`getEffectiveAccountType`), not stored.

## Consequences

- One database, simple ops, cross-org queries for the platform admin are easy.
- Isolation depends on every query including the right scope. A missed `WHERE` would leak data.
- A forged cookie gives nothing, because membership is checked server-side.

## Alternatives considered

- **Schema or database per tenant:** strong isolation, heavy ops for a solo project.
- **Postgres row-level security:** best long-term fix for the "missed WHERE" risk; planned, not done.
