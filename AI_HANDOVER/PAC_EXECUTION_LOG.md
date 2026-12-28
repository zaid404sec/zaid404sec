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
