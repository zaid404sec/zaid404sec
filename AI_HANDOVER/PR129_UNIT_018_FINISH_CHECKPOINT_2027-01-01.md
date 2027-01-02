# UNIT-018 FINISH CHECKPOINT — SAVED-INVOICE LATER PAYMENT — 1 JANUARY 2027

## Durable source/test checkpoint
- Repository: `zaid404sec/zaid404sec`; PR #129 remains Open / Draft / Unmerged.
- Branch: `work/pac-complete-implementation-20261227`
- UNIT-018 source/test commit: `e63f6c7a2997de868992fa80628feafd565f4c03`
- Start / rollback anchor: `0817c0df2f699f4fef56efb9b4080f4b8aff2c87`
- Application implementation baseline: UNIT-017 source `d77dc4ebf5094f710c5eaef40f13104bbabf3b48`
- App package: `com.washdesk.carwash.v53`; current candidate version 2.22.20.

## Scope and implementation disposition
The handoff's existing saved-invoice later-payment implementation was retained; this unit did not create a parallel payment path or change production RPC logic. The existing invoice form shows original invoice amount, received amounts/balance, exposes receipt history, and submits linked customer payment to the canonical online Owner-only RPC with stable payment ID/idempotency and rollback on failure. Reversal continues through the dedicated canonical reversal RPC and preserves audit history.

New acceptance/test assets committed:
- `car-wash-erp/scripts/pac-invoice-later-payment-acceptance.sql` (new isolated PostgreSQL scenario)
- `car-wash-erp/scripts/pac-customer-payment-migration-test.sql` (includes the UNIT-018 script with psql `\\ir`)
- `car-wash-erp/scripts/pac-customer-payment-regression.mjs` (full source regression asserts the exact acceptance SQL is present)

## Exact disposable PostgreSQL test results
The isolated database test executes after the existing migration/RLS/FIFO tests and exercises the existing functions from the migration:

1. Creates a saved invoice for ₹1,000 with no receipt.
2. Collects ₹400 cash; retries the same payment ID and idempotency key; confirms only one transaction header is created.
3. Collects ₹300 UPI; verifies net paid ₹700 and due ₹300.
4. Reverses the ₹300 receipt with a reason; retries reversal and the same receipt; confirms both are idempotent and the reversed receipt cannot be reposted.
5. Verifies net paid ₹400 and due ₹600; both original receipt rows remain in the invoice payment history; one reversal audit event exists; cash is ₹400 and active UPI is ₹0 (reversed ₹300 excluded).
6. Creates a second saved ₹1,000 invoice and collects ₹400 cash + ₹600 bank transfer; verifies net paid ₹1,000, due ₹0, exactly two posted receipt rows, cash ₹400 and bank ₹600.

Confirmed run evidence:
- [Push Local AI / PostgreSQL validation #53168661640](https://github.com/zaid404sec/zaid404sec/actions/runs/53168661640) — SUCCESS.
- [PR Local AI / PostgreSQL validation #53168666625](https://github.com/zaid404sec/zaid404sec/actions/runs/53168666625) — SUCCESS.
- Job log for PostgreSQL job `164645457932` explicitly prints: `PASS: UNIT-018 saved-invoice ₹1,000 later-payment, partial balance, reversal, idempotent retry, history and daily cash/bank reconciliation.`
- The same PostgreSQL workflow also passed existing customer-collection FIFO, partial/manual allocation, overpayment, reversal, idempotency and Owner-only RLS tests.
- [Public website and live booking checks #53168666615](https://github.com/zaid404sec/zaid404sec/actions/runs/53168666615) — SUCCESS (read-only public checks).
- [Installer workflow #53168666602](https://github.com/zaid404sec/zaid404sec/actions/runs/53168666602) — in progress at checkpoint creation; its Android `Validate app syntax and business calculations` step passed, but final APK/EXE artifact completion and hashes are not yet confirmed.

## Acceptance boundary
- UNIT-018: source acceptance coverage + disposable PostgreSQL execution + full app source validation step: PASS.
- Production Supabase schema/data, actual customer receipts, physical Android/Windows flows, accounting live reconciliation and Owner acceptance: NOT TESTED; no production migration/write occurred.
- Android functional control inventory: 751 NOT TESTED. Windows 746 NOT TESTED + 5 platform-only N/A. Zero physical controls accepted.
- Do not claim release completion from test pass. Build artifacts from UNIT-018 commit remain pending until Installer run #53168666602 completes and each package is extracted, identified and hash-verified.
- No Vercel production deploy, PR merge, real customer message, or production payment was performed.

## Next unit
UNIT-019 — independently verify the existing combined customer outstanding collection against the handoff's exact multi-invoice allocation example: ₹2,650 total due, ₹2,000 received, deterministic FIFO allocation / optional Owner manual allocation, ₹650 left due, one receipt header, no duplicate allocation on retry; reconcile each invoice and cash/bank reports using the disposable PostgreSQL database.
