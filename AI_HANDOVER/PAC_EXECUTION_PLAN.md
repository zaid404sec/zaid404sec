# PRIME AUTO CARE — PAC EXECUTION PLAN

Updated 28 December 2026 · PR #129 · work/pac-complete-implementation-20261227

## Current checkpoint
- PR #129 is Open / Draft / Unmerged.
- Latest successful full build checkpoint before the collections migration repair: 07a707c1830d121ea7a4c8cfe167e2d69fc232c1; build run 52228543180 and public website run 52228543199 both passed.
- APK is debug-signed; Windows EXE is unsigned. These are development candidates, not approved production upgrade installers.
- Current batch is repairing customer-level collection SQL from the clean single-definition baseline, adding exact structural assertions and re-running validation. No Supabase production migrations have been applied.
- Production Supabase remains read-only. The main Vercel production alias remains on the earlier website branch.

## Work packages
| Batch | Priority | IDs / legacy areas | Definition of done |
|---|---|---|---|
| 1. Invoice and customer outstanding | P0 | PAC-122..191; LEG-051..082 | Atomic invoice save/retry; full/partial/multiple receipts; FIFO/manual allocation; complete-collection reversal; balances reconcile across customer, dashboard, report, PDF and Excel; Owner-only; restored staging and rollback test. |
| 2. Data integrity, permissions, backup | P0 | PAC-456..498; LEG-321..360 plus final gates | Owner/Member/anon/wrong-workspace negative tests; migration apply/rollback on restored staging; row and financial totals match; RLS/SECURITY DEFINER review. |
| 3. Service catalogue | P1 | PAC-076..121; LEG-001..042 | Preserve IDs/rates/categories/status/duplicate Water Wash Only and historical text; PPF absent; Superbike inactive quote-required; compare staged migration before/after. |
| 4. Customers, booking, job workflow | P1 | PAC-192..231; LEG-083..113 | Multi-vehicle synthetic customers; duplicate booking and last-slot concurrency; permitted Owner/Staff status changes logged and synchronized. |
| 5. Staff, inventory, purchases, expenses | P1 | PAC-232..309; LEG-187..228 | Month-end salary/advance/attendance; inventory stock ledger; supplier payable separate from cash paid; personal and operating expenses separate; retry/reversal tests. |
| 6. Reports and documents | P1 | PAC-310..353; LEG-229..262 | Dashboard/daily/monthly/PDF/Excel reconcile to controlled ledger; native file open/save and share payload verified. |
| 7. Main and booking websites | P2 | PAC-354..391; LEG-289..334 | Exact-PR preview, mobile/desktop, real 3D effects, WebGL-off/reduced-motion/performance, booking and lead form persisted once to isolated backend. |
| 8. CRM and AI automation | P2 | PAC-392..455; LEG-114..186 | Recover original Google-origin prompt verbatim or record source recovery blocker; secure CRM schema on staging; Ollama/n8n/Evolution/Meta local test; consent/STOP/quiet-hours/idempotency; no live customer sends. |
| 9. Release engineering and UAT | P3 | PAC-499..555; LEG-342..360 and final gates | Same-head artifact manifest/hashes; original Android signing match or side-by-side QA; Authenticode signing; Vercel preview; Owner UAT after stable candidates. |

## Current Batch 1
1. Restore the customer collection migration from its clean one-table/one-policy/one-collect/one-reverse implementation baseline.
2. Place a fail-closed backup SHA, staging SHA, restore flag and Owner approval gate before all DDL.
3. Assert exactly one transaction boundary, collection table, RLS policy, collect RPC, reversal RPC and gate order.
4. Run focused customer payment regression, then the complete npm validation suite and fresh Android/Windows CI.
5. Reconcile customer profile, invoice rows, outstanding totals, reports, PDFs, retries and reversals in isolated restored staging.
6. Do not apply the migration to production without a separate Owner approval after backup/restore and data-impact review.

## Change-set rules
Reinspect files before editing; use integer paise or decimal-safe arithmetic; never add an editable second balance source. Test success, invalid input, duplicate, concurrency, permission denial and offline/retry. Update every linked status only when complete acceptance evidence exists. Keep PR #129 Draft/Open and production unchanged.