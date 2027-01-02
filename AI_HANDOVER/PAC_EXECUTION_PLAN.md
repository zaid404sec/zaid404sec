# PRIME AUTO CARE — PAC EXECUTION PLAN

**Updated:** 28 December 2026 · Repository `zaid404sec/zaid404sec` · PR #129 · `work/pac-complete-implementation-20261227`

## Current verified checkpoint
- PR #129 remains Open / Draft / Unmerged.
- The expanded scope is now **558** PAC requirements: **68 YES / 490 NO**. The 360-item legacy list is recovered from the uploaded mandate's Annex B and fully row-mapped in `PAC_360_CROSSWALK.md`; the previous 365-item Owner checklist remains a distinct 365-row list with 4 YES / 361 NO.
- Development APK/EXE delivered from run [52252316083](https://github.com/zaid404sec/zaid404sec/actions/runs/52252316083), source head f587057a17fe48ca19b81e79e73f11fef9ce9233; inner manifest checksums matched. APK debug-signed; Windows EXE unsigned. B1 source head b40c265d714aa8071a8918850efe0b670673706a passed installer CI [52263042241](https://github.com/zaid404sec/zaid404sec/actions/runs/52263042241) and website CI [52263042140](https://github.com/zaid404sec/zaid404sec/actions/runs/52263042140).
- Customer-collection migration has been reconstructed as a single transaction with a fail-closed gate before DDL and new regression structural assertions. No Supabase migration has been applied to production.
- New PAC-556/557/558 were added for the two Owner videos, full site-link verification and catalogue-grounded AI explanations.
- New website link crawler is wired to `npm run validate` and public website CI. AI service answer now fetches the current Owner service catalogue server-side, with no numeric rates exposed to Ollama.
- Production Vercel remains on the older branch; no PR #129 preview or production promotion. Production Supabase remains unchanged/read-only.

## Work packages and definition of done

| Batch | Priority | PAC / Legacy coverage | Implementation scope | Definition of done |
|---|---|---|---|---|
| 1 — Invoice and customer outstanding | P0 | PAC-122..191; LEG-051..082 | Save Invoice, transactional ledger, full/partial/multiple receipts, customer FIFO/manual allocations, reversal, old balance vs new invoice collections. | Atomic save and idempotent retries; decimal-safe amounts; payment/allocations append-only; same Owner/customer balances reconcile on dashboard, customer profile, reports, PDF and Excel; authenticated negative tests; apply/rollback in isolated restored staging. |
| 2 — Data integrity, backup and role enforcement | P0 | PAC-456..498; LEG-139 and LEG-321..360 plus final gates | Workspace/Owner/Staff permissions, device limits, RLS, backup/restore, all gated migrations. | Owner/Member/anon/wrong-workspace/revoked-device matrix; verified backup and isolated restore; migration pre/post count and financial checksum comparison; rollback rehearsal; advisor review. |
| 3 — Service catalogue and current business rules | P1 | PAC-076..121, PAC-558; LEG-001..042 and LEG-152 | Current catalogue labels, category and rate integrity, duplicate Water Wash Only IDs, quote-required and private/taxi distinctions; safe AI explanations. | No stable ID/rate/history loss; PPF absent; Superbike quote-only; AI context comes from live Owner catalogue and never exposes numeric prices or invents rates; adversarial response regression. |
| 4 — Customers, vehicles, booking and job workflow | P1 | PAC-192..231; LEG-083..113 | Customer CRUD and profile/history, multi-vehicle, booking slot/capacity, staff-assigned booking, accept/reject/cancel. | Duplicate submission and last-slot concurrency tests; valid Owner/Staff permissions; booking state/audit sync; persisted synthetic flow through public preview and app. |
| 5 — Staff/payroll, inventory, purchases and expenses | P1 | PAC-232..309; LEG-187..228 | Salary payable/paid, staff advances and FIFO recovery, attendance; stock ledger, supplier payable vs cash paid; operating vs personal expenses. | Month-boundary synthetic matrix, idempotency/reversal, no hard-coded salary rate; stock/payable/cash totals reconcile across app and export. |
| 6 — Reports and PDFs/Excel/share | P1 | PAC-310..353; LEG-229..262 | Dashboard metrics, day/month reports, cash/UPI/online splits, invoice and outstanding PDFs, WhatsApp native share. | Controlled fixture totals reconcile; PDFs/Excel open and render on target platforms; share attachment/caption/recipient prepared correctly; owner samples later used for exact template match. |
| 7 — Main and booking website | P2 | PAC-354..391, PAC-556/557; LEG-263..334 and LEG-300/341 | Responsive premium 3D website, booking site, link/call-to-action audit, video reference review. | PR preview from exact head; mobile/desktop and keyboard tests; actual 3D effects, WebGL-off/reduced motion; all internal links/assets/fragments pass crawler; external domains allowlisted and live destinations checked; booking persisted once into isolated backend; review both Owner videos by timestamp when supplied. |
| 8 — CRM, AI and communication | P2 | PAC-392..455, PAC-558; LEG-114..186 and LEG-152 | Secure leads/activity, live service catalogue context, Ollama, n8n, Evolution/WhatsApp, Meta/Instagram, FCM and notification rules. | Owner-only CRM, opt-in provenance, STOP/opt-out, last-moment consent, quiet hours, idempotency and audit; Docker services healthy; n8n workflow import/credentials and local Ollama adversarial test; provider sandbox callback evidence. All real sends stay disabled. |
| 9 — Release, signing and UAT | P3 | PAC-499..555; LEG-342..360 and unnumbered approval gates | Current-head APK/EXE/source/handover, signer, Windows certificate, Vercel preview, Owner UAT. | Manifest and inner/outer checksums match one exact build SHA; package assets/runtime verified; Android original certificate matched or isolated QA ID; Authenticode verified; preview visually tested; only then Owner hardware UAT and separate production approvals. |

## Active implementation batch
**Batch B1 — Invoice Save / billing integrity.** Source changes add bounded transient retries with stable IDs, finite monetary input validation, paise rounding and actual receipt-date capture. Focused source regressions and exact-head CI pass; isolated invoice save/reconciliation remains NO. Customer collections migration requires backup, staging/restore and Owner approval; not applied to production.
1. Preserve clean single-table/single-policy/single-collect/single-reverse migration.
2. Keep fail-closed backup SHA, staging SHA, restore flag and Owner approval check ahead of first DDL.
3. Assert one BEGIN, one COMMIT, one transaction table, one RLS policy, one collect RPC and one reverse RPC.
4. Run targeted payment regression, full `npm run validate`, and fresh Android/Windows builds.
5. After isolated restore environment is active, run full payment/collection matrix and rollback. Do not apply production migration without separate Owner approval.

**Parallel P2 slice underway:** PAC-557 link crawler and PAC-558 safe AI catalogue context. Both are source-complete enough for regression, but remain NO until the current CI and configured staging tests pass.

## Owner/external dependencies — only these block their own row
- PAC-018: original first ERP requirements PDF (not yet located); the 360 checklist itself is recovered.
- PAC-330/331: invoice and outstanding statement sample PDFs for exact visual matching.
- PAC-556: two reference video files or stable URLs (not found in accessible materials).
- PAC-489..498: Owner-controlled verified backup/restore, staging evidence and approval.
- PAC-502/503/506: Android production signing and Windows Authenticode certificates through secure secret configuration.
- PAC-392..455: relevant provider credentials/scopes in provider secure stores.
- PAC-537..551: existing Vercel project Git linkage and an isolated PR preview; production promotion is separate.
- PAC-507/546/547: physical test hardware and later UAT window after stable signed candidates.

No private key, password or service-role secret is requested in chat. Work continues on all other requirements.

## Owner follow-on: combined customer collections and invoice balances — 30 December 2026

This implementation slice is source/test/build-complete on `6e1e2aa6306264ca550c257df22816d3995c8acc`; its requirement acceptance is still separate from physical Owner UAT and production activation. Do not change outstanding PAC/LEG/Owner checklist NO rows to YES solely from CI.

- Customer lookup results, customer mobile/desktop lists, customer profile and payment history now expose total collections across the customer's invoices/vehicles as distinct from current outstanding.
- FIFO collection preview displays per-invoice prior due, applied receipt and remaining due. ₹250 receipt against an oldest ₹500 invoice leaves ₹250 due on that same invoice; newer invoices receive nothing until older due is cleared. Manual allocation remains with per-invoice limits and exact total checks; server RPC is authoritative.
- New Bill shows previous outstanding + current invoice total + current invoice initial receipt + current invoice balance + projected combined customer due. Old debt remains separate from new invoice grandTotal. New bill initial payment is not used to settle old bills.
- Stored issue-time balance snapshot is rendered in invoice HTML/recovery renderer/PDF/TXT. Total collection aggregation counts posted allocation rows once to avoid duplicate transaction header counting.
- Evidence: installer #1684, website #738, local AI/PostgreSQL #350 all pass on the same source SHA. Full details/hashes in `PR129_CUSTOMER_COLLECTION_BALANCE_CHECKPOINT_2026-12-30.md`.
- Production payment schema/RPCs remain absent; do not apply the existing gated payment migration until the verified complete Owner backup, isolated restore, migration/RLS review and explicit Owner approval exist. No production write occurred.
- Required remaining: secure signing, production backup/restore/security/approval, then approved live synthetic collection / FIFO partial / reversal / retry / cross-device confirmation and physical Owner/staff UAT. This slice does not mark the 667-control audit complete.

## Current resume pointer — UNIT-013 complete, UNIT-014 next (1 January 2027)

- UNIT-013 source/test/build complete on `2d26d636360b276368abb17901453a00fc7866cd`; details and rollback boundary are in `AI_HANDOVER/PR129_UNIT_013_FINISH_CHECKPOINT_2027-01-01.md`.
- Installer #1712, Website #766 and Local AI/PostgreSQL #391 pass on that exact source SHA. Vehicle migration remains gated and NOT deployed. Physical UAT not performed; all 697 control rows remain NOT TESTED.
- Next UNIT-014: inspect existing purchases one-item object shape, movements, sync merge, supplier payments, backups and all reports/exports; design backwards-compatible parent/header + stable child lines, prove one atomic merge in disposable DB, and only then move to UNIT-015 UI. Existing flat purchase rows remain readable/editable.
