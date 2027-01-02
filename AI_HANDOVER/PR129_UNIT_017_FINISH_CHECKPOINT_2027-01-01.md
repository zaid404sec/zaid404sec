# UNIT-017 — Supplier payment and purchase lifecycle controls — 1 January 2027

## Durable source checkpoint
- PR #129 remains Open / Draft / Unmerged.
- Branch: `work/pac-complete-implementation-20261227`
- Source commit: `d77dc4ebf5094f710c5eaef40f13104bbabf3b48`
- Validation runner commit: `257a8d8efab2f8f1dc0cc8d732bb5e10d4911b37`
- Previous Unit016 finish checkpoint: `3926bb35953e0c37dc0894f9d1f011e48e5c505f`
- App version/package at this checkpoint: 2.22.20 / `com.washdesk.carwash.v53`.

## Implemented source scope
1. Separate supplier-payment receipt records with stable IDs, integer-paise amounts, method/date/reference/note, no-overpayment validation, idempotency and online Owner cloud confirmation/rollback.
2. Linked correction as reversal plus replacement; originals stay in history; duplicate reversal is rejected.
3. Multi-line purchase edit preserving parent/line IDs and payment history; append-only stock compensation for old and changed lines; stable movement anchors for repeat edits; weighted-average valuation; rejects incomplete or inconsistent source movements and protected downstream/later-stock dependencies; one Owner-only atomic mutation boundary.
4. Separate cancellation and permanent-delete actions. Cancellation requires unpaid/no protected downstream dependencies and appends stock compensation with reason/audit. Permanent delete is only for eligible never-paid, unedited and unreferenced mistakes, with before-image audit and durable sync tombstone.
5. Non-stock-tracked product lines do not change stock quantity/value.
6. Dated cash/online outflows use actual supplier receipts, not the full credit purchase voucher; undated legacy opening payments are excluded from dated totals.
7. Control inventory adds 20 records, taking the tracked inventory to 751.

## Changed source
- `car-wash-erp/index.html`
- `car-wash-erp/package.json`
- `car-wash-erp/scripts/pac-financial-actions-regression.mjs`
- `car-wash-erp/scripts/pac-purchase-correction-regression.mjs`
- `car-wash-erp/scripts/pac-purchase-model-regression.mjs`
- `car-wash-erp/scripts/pac-purchase-v2-ledger-regression.mjs` (new)
- `car-wash-erp/scripts/pac-report-export-regression.mjs`
- `car-wash-erp/scripts/validate-app.mjs`
- `car-wash-erp/src/purchase-model.mjs`
- `car-wash-erp/src/report-export.js`
- `docs/functional-audit/button-inventory.csv`

## Automated verification
- Full `npm run validate`: PASS in Actions run [#53167542709](https://github.com/zaid404sec/zaid404sec/actions/runs/53167542709).
- Before applying the patch, the guarded runner verified the live ancestor, all 10 exact Unit016 baseline Git blob hashes, all 18 payload chunk Git hashes, SHA-256 of base64/compressed/patch payloads, patch apply check, and the exact 11-file source change set.
- The full suite passed the Unit017 supplier-payment ledger regression, purchase corrections/model/report regressions, 751-control source audit, inventory creation, billing, booking, staff advance/payroll, AI CRM, customer-payment/vehicle, backup, UI/UX, public website link and booking source checks.
- The test runner bound reporting to the real purchase-model exports and generated the same PWA/icon assets required by the installer workflow.
- Tests ran after patch application in the guarded runner; the source commit contains the same validated application changes and removes only the temporary transfer files/workflow.

## Acceptance boundaries
- UNIT-017: SOURCE + FULL AUTOMATED VALIDATION PASS.
- Supplier/customer live RPC transactions and production migrations: NOT TESTED; migrations unapplied.
- Android control inventory: 751 NOT TESTED; Windows: 746 NOT TESTED + 5 Android-only N/A; 0 physically accepted.
- APK/EXE built from this Unit017 source commit: NOT YET VERIFIED. Do not relabel the prior Unit016 v2.22.20 binaries as Unit017 artifacts.
- Physical Android/Windows interaction, customer-to-booking-to-invoice-to-payment walkthrough, live ledger reconciliation, signed production builds, and Owner acceptance: NOT TESTED/BLOCKED.
- No production data/DDL/migration, deployment, external message or PR merge occurred.

## Next unit
UNIT-018 — strengthen and independently verify the existing saved-invoice later-payment path using a disposable PostgreSQL regression: ₹1,000 invoice, ₹400 + ₹300 partial receipts, reverse one ₹300 receipt, validate due/status/allocations/cash-bank reports and idempotent retry. Existing UI/RPC source is present; do not duplicate it or apply a production migration without the full approval gate.
