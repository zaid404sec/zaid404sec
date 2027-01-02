# PAC execution log

Production Supabase data and Vercel production aliases remained read-only/unmodified. No production migration, row write, promotion, public release or customer message occurred.

## 28 December 2026 — Batch B1: Invoice Save / billing integrity source slice

### Implementation
- Added car-wash-erp/src/cloud-sync-retry.mjs: bounded retry for transient PostgreSQL timeout/lock/deadlock/serialization and network errors; permission and validation failures are not retried.
- Updated car-wash-erp/src/cloud-sync.js: reuse the exact same payload/stable IDs on retry for generic workspace sync and the dedicated atomic invoice RPC.
- Updated car-wash-erp/index.html: finite quantity/rate/GST/discount/payment validation; INR paise rounding; initial receipt uses actual payment date independently of a backdated invoice date.
- Updated pac-release-regression.mjs and validate-app.mjs with retry, finite-input, rounded-total and payment-date regression checks.

### Commits
- 72b8fab97aeb0629589ee88030d7b41b80b3a2db (initial helper, later renamed)
- b8bd93e09d897323817608bb6cd28c4e2276df93 (wire helper into sync and invoice RPC)
- 79469ef632a6f3329f713f3043ee5b8477497889 (retry regression)
- fc8508bccb7c8041e976dd7ca56b463b7aaadd1c; 71f19d8960282ccf26ca0a07145c0069fc16415b; 82476323ab772ee9fd786bd5cbdcfdb2ee011d30; 12d819d20a07411bf960de6ba260b93bf4209b7c (ESM helper naming/import)
- 7e030e907b50eeeab0eb5cb0bc4e8ad444e0ebb9 (invoice input validation and money handling)
- 9ad7c168544304dd060727fc918c8c9b07ba2c92 (restore Additional Work handler boundary)
- c9996e30cc56d531da13abf56fe884c2374388ac (billing regression assertions)
- b40c265d714aa8071a8918850efe0b670673706a (validator calculation fixture)

### Focused tests
- node scripts/pac-release-regression.mjs — PASS on extracted app source.
- node scripts/pac-customer-payment-regression.mjs — PASS (source-level only; no live migration or DB write).
- node scripts/pac-staff-advance-recovery-regression.mjs — PASS.
- node scripts/pac-backup-regression.mjs — PASS.
- Full validate-app was not runnable locally because esbuild was not installed in the app-only ZIP; the full Android/Windows CI on this exact head completed successfully, including the source validation job.
- Original prompt verifier requires the full repo-root AI_HANDOVER directory; the full source/handover/release CI job completed successfully.

### CI evidence
- Installer workflow #52263042241, source b40c265d714aa8071a8918850efe0b670673706a: Android job 161621357913 PASS; Windows job 161621357553 PASS; Edge Function check 161621357962 PASS; source/handover/release check 161623495441 PASS.
- Website workflow #52263042140, same source SHA: website/booking job 161621356890 PASS.

### Production / acceptance limits
- Read-only Supabase checks confirmed washdesk_commit_invoice exists, is executable by authenticated members, stock-ledger version is 1 and invoice migration is applied.
- Historic PostgREST logs show SQLSTATE 57014 timeouts on generic washdesk_merge_sync. This proves a sync timeout class; it does not prove a reported Save Invoice failure originated in washdesk_commit_invoice.
- Customer collections migration is not applied in production and retains backup/staging/Owner approval gates.
- No PAC status moved from NO to YES. Synthetic invoice -> ledger -> customer balance -> dashboard/report/PDF reconciliation still requires isolated staging.


## 28 December 2026 — Part 1 checkpoint

- Source commit: e12b24321da455c7488546d0da9e24f6a5d3b39d; candidate 2.22.9 / versionCode 22209 / package com.washdesk.carwash.v53.
- Stable-ID display mapping wired to Services/New Bill; seven public booking mappings distinguish private car/SUV; saved service prices and IDs preserved; inactive service guard; Superbike inactive/quote required.
- Dashboard receipt categories and Asia/Kolkata validation checks corrected.
- Saved-invoice customer-linked receipts route to the existing atomic payment RPC with one-invoice allocation, persistent payment ID/idempotency key and retry-safe form; shared-cloud walk-ins without customer profile fail closed; disconnected local receipts labelled.
- Recovered and inspected two-page invoice sample; outstanding statement sample remains unavailable.
- Workflow #1325 on e12b24321da455c7488546d0da9e24f6a5d3b39d: Android, Windows, Edge type-check and source/handover/release package all passed.
- APK 57,832,619 bytes, SHA fc1a0ff6e560d8524b09610f35897b8a34c64867e17eebbdab5f971c4efe71f6; Debug cert SHA 3e06b79eb49df4aa0f3911a00b3596d2455893eeee68695181d19980272c0a1c.
- EXE 94,346,493 bytes, SHA 0f17ed48be4a5ce3c4759fad5f27c9e60458bbe60e22973416ac5160abd3bef5; publisher signature not verified.
- Part 1 PAC: 176 rows (4 retained YES / 172 NO); LEG: 106 rows (2 retained YES / 104 NO); Owner-365 separate (4 YES / 361 NO). No NO acceptance rows promoted.
- Customer/service migrations remain unapplied; no production SQL/data writes, Vercel promotion, PR merge, customer message or manual Owner test. Owner UAT and physical-device tests remain pending.


## 28 December 2026 — Part 1 source reconciliation continuation

- Recovered the attached five-part work-order package, Master Completion Mandate, implementation index and new-chat handover. The protected original AI Marketing/CRM prompt remains unchanged.
- Continued existing PR #129 only. Added customer E.164 create/edit storage, customer booking/service history, timestamped actor note history (including replaced/cleared CRM note values), and seven approved invoice service-group labels.
- Aligned the Additional Services & Supplies migration/display name. Tyre & Rim Cleaning is an enquiry/display label only in this checkpoint; no new stable billable service ID or price was invented.
- Reconciled Part 1 NO rows into dashboard, service catalogue, billing/collections, CRM, missing sample and PDF/share classes. PAC/LEG/Owner-365 status counts remain unchanged; no NO became YES.
- Current candidate metadata: 2.22.12, Android versionCode 22212, package com.washdesk.carwash.v53. The current-head full installer workflow must pass before binary delivery; older 2.22.9 artifacts are not current.
- Supabase staging remains inactive; no staging or production migration/write occurred. No Owner UAT, customer message, Vercel production promotion or PR merge occurred.


## 28 December 2026 — Part 1 2.22.12 binary checkpoint

- Exact source SHA: 3b2b09af4d16175d06b6cd1020b38b0f46eb600f.
- GitHub Actions #52314963714: Android APK, Windows installer, Edge Function type-check, and source/handover/full release package all PASS.
- APK artifact 18056694281; SHA-256 76be0ce346d997e96e04324f2ba05c5cd4f8cec922d797510d82658d43f8da7e; version 2.22.12 / versionCode 22212 / package com.washdesk.carwash.v53. Debug signer; no production Android signing keystore.
- Windows artifact 18058308320; EXE SHA-256 ea4da045db94a69ddee9858a357a2c34c6d30512523c8c3b617e763f7856037b; unsigned Authenticode; 32-bit PE setup bootstrap.
- Full release artifact 18057832705; nested release ZIP SHA-256 05dbf11416abdcfba468634bc72bc1ea2e6a9303fe181239612e8ba5d5330799; internal SHA256SUMS verified and extracted APK/EXE matched standalone binaries.
- No acceptance status was promoted; no production data/migrations, Vercel production promotion, outbound customer message, manual Owner UAT or PR merge.


## 28 December 2026 — Part 1 corrective source checkpoint 53d9d30ccd2164375f98b647eb0eef651150eeb8

- Corrected the service display-name rollback mapping for `mh96zox228d8` from the hyphen variant to the exact forward migration name `Floor Mat Supply – Tray Type` (en dash).
- Added `car-wash-erp/scripts/pac-part1-guards-regression.mjs` and wired it into `npm run validate`. It asserts exact equality for all 25 service IDs/names across forward and rollback maps and preserves the distinct Water-Only IDs; it tests E.164 domestic/international normalization, self-exclusion on customer edit and add/edit duplicate guard wiring; it verifies the canonical server merge executes `washdesk_assert_unique_customer_keys`.
- Focused local regressions: Part 1 core, guard regression, release regression, customer payment, backup, staff advance, CRM hardening, original AI prompt verifier, website-link crawl, public website checks and AI CRM suite passed. UI UX source regression requires the generated `additional-work.bundle.js` (created by package preparation); full `validate-app.mjs` could not start because npm dependency installation timed out before esbuild became available.
- Installer workflow #52325700291 is queued for this commit. No PAC/LEG/Owner-365 NO status was changed.
- Supabase staging remains inactive; no staging or production SQL/data write or migration occurred. No Vercel production promotion, outbound customer message, physical Owner testing or PR merge occurred.

## 30 December 2026 — Customer collection / New Bill / invoice account snapshot slice

- Inspected the Owner Implementation Pack and screenshot. Verified the displayed production failure accurately reports that no receipt was recorded because the shared customer-payment RPC is not installed.
- Continued only on existing PR #129 / branch `work/pac-complete-implementation-20261227`.
- Added customer-level aggregate totals across invoices/vehicles in customer search, customer list, profile and payment history. Collections are calculated once from posted invoice allocation rows; void/reversed receipts are excluded and cancelled invoice balances are excluded from current outstanding.
- Added per-invoice FIFO/manual previews. Actual application FIFO helper behavioral test: oldest invoice ₹500 due + collection ₹250 -> ₹250 applied to oldest invoice, ₹250 left on same invoice, newer invoice untouched.
- New Bill now shows previous outstanding, new invoice total, payment received for this invoice, new invoice balance and projected total customer outstanding. Existing debt is not added to new invoice grandTotal; new bill initial receipt only pays that new invoice.
- Stored an issue-time customer-balance snapshot on new invoices and added that snapshot to customer-facing invoice HTML/recovery renderer/PDF/TXT. Previous bills remain separate.
- Updated `pac-customer-payment-regression.mjs` for customer aggregate, FIFO helper execution, ₹500/₹250 case, invoice snapshot helper execution, walk-in null snapshot and grand-total separation.
- Commits include UI implementation `5d6ce9a935a02ca18d997dc23ae5bacfeaaaebb8`, renderer correction `23b500e780ec73420f27360e680d68cc29bf64b8`, regression/helper fixes culminating in `6e1e2aa6306264ca550c257df22816d3995c8acc`.
- CI current-source pass: Installer #1684; Website #738; Local AI/PostgreSQL #350. Disposable PG tests for customer payment FIFO, idempotency, reversal and Owner RLS passed. These are not live production or physical device tests.
- Production schema check read-only confirms `washdesk_customer_payment_transactions`, `washdesk_collect_customer_payment` and `washdesk_reverse_customer_payment` are absent. CRM tables/Edge Functions also remain absent. No production DDL, migration, RPC deploy, payment, CRM lead, outbound message or deployment performed.
- Artifact and signing hashes, file sizes, production gates and next actions are recorded in `PR129_CUSTOMER_COLLECTION_BALANCE_CHECKPOINT_2026-12-30.md`.

## 1 January 2027 — UNIT-013 Customer Vehicle Edit / Archive / Restore

- Implemented Owner-only online Add/Edit/Archive/Restore flows with stable operation IDs, append-only lifecycle history, local rollback on unconfirmed acknowledgement, and explicit uncertain-commit messaging.
- Archived vehicles are soft-retained, preserve all history and are excluded from active selection/booking/loyalty; stable vehicle IDs scope new invoice loyalty history, with legacy no-ID fallback.
- Added gated SQL migration and disposable PG regression/CI. It was NOT applied to production.
- Application regression and exact-head build workflows passed on `2d26d636360b276368abb17901453a00fc7866cd`: installer #1712, Website #766, Local AI/PostgreSQL #391.
- Updated source audit inventory to 697 controls; physical test statuses remain NOT TESTED, 0 accepted. APK debug-signed, Windows installer unsigned.
- No production data/schema/function/migration/deploy/customer message/write and no PR merge.
- Finish checkpoint: `AI_HANDOVER/PR129_UNIT_013_FINISH_CHECKPOINT_2027-01-01.md`, commit `3f4601dd014b1fd221e49365fe2d2ca4d28365fd`. Next UNIT-014 is backwards-compatible multi-line purchase data model.
