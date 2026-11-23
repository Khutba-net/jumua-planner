# Postmortem: Live Stripe checkout returned 500

| | |
|---|---|
| **Date** | 2026-10-11 to 2026-10-12 |
| **Severity** | High — new customers could not pay |
| **Status** | Resolved |
| **Author** | MD Zulker Nyne |

## Summary

After adding yearly billing, `POST /api/stripe/checkout` failed with HTTP 500 in live mode. Test mode had worked. The cause was Stripe Managed Payments requiring a valid product `tax_code` on inline `price_data`, combined with a pinned API version. Fixed by setting `tax_code: "txcd_10103000"` and removing the pinned `apiVersion`.

## Impact

- Users could not start a paid subscription from Settings or from the landing page plan buttons.
- Existing subscribers were not affected.
- Duration: about one day.

## Timeline (all 2026)

| When | Event | Commit |
|---|---|---|
| 21 Sep | `tax_code` first added for Managed Payments | `829ef12` |
| 11 Oct | Yearly billing added; checkout refactored | `a635cd2` |
| 11 Oct | Checkout errors in production; debug detail returned in response | `a5ebd3f` |
| 11 Oct | Tried disabling `managed_payments` | `f49d30d` |
| 11 Oct | Tried auto-setting tax code on products | `b724c57` |
| 11 Oct | Reverted to inline `price_data` with monthly/yearly | `21e8399` |
| 11 Oct | Removed `tax_code` → still failing | `4f74943` |
| 11 Oct | Restored `tax_code` | `f101c86` |
| 12 Oct | Removed `tax_code` again; exposed Stripe error code | `d6ac46f`, `023216e`, `4d5669b` |
| 12 Oct | Removed pinned API version | `0694017` |
| 12 Oct | **Fix:** correct `tax_code` `txcd_10103000` | `9362133` |
| 12 Oct | Removed debug error details from response | `9b6b188` |

## Root cause

Live accounts using Managed Payments reject Checkout sessions whose product has no valid tax code. The code had flip-flopped between "no tax code" and "a tax code", and the pinned API version (`2026-08-26.dahlia`) changed how the error surfaced. The real Stripe error code was not logged, so each fix was a guess.

## What went well

- Existing subscribers were unaffected.
- Once the Stripe error code was visible, the fix took one commit.

## What went wrong

- No reproduction in test mode: test and live behaved differently.
- Debug output was added to API **responses** rather than logs (a small info leak, later removed).
- About 10 commits of trial-and-error deployed straight to production.

## Action items

- [ ] Log full Stripe errors (code, type, request id) to Sentry; never return them to the client.
- [ ] Add a Stripe-CLI-driven test for checkout + webhook (`stripe listen`, `stripe trigger`).
- [ ] Do one live-mode smoke test with a real card and refund after every billing change.
- [ ] Use Vercel preview deployments with test keys for billing experiments instead of `main`.
