# PRIME AUTO CARE — PR #129 Master Implementation Directive
**Owner execution contract · 1 January 2027 · PAC-PR129-20261229**

## 0. Mission and authority

Continue the existing PRIME AUTO CARE / WashDesk application in repository `zaid404sec/zaid404sec`, PR #129, branch `work/pac-complete-implementation-20261227`. This is a continuation, not a replacement project. The required outcome is a reliable Android APK and matching Windows x64 EXE, while preserving the existing main website and public booking website.

The full Owner directives are preserved unchanged in the downloaded master ZIP as:
- `SOURCE_FUNCTIONAL_ACCOUNTING_DIRECTIVE.md`
- `SOURCE_UNIFIED_UI_UX_DIRECTIVE.md`

The combined master file integrates them and adds Customer Vehicle Management. Do not drop requirements from either original. Work as an accounting-system engineer, Android/desktop engineer, backend/database engineer, QA engineer and release engineer.

Priority: accounting correctness/data integrity → actual functional behavior/authorization → purchases, inventory, collections, payroll, expenses and reports → Android/Windows parity → usability/accessibility/performance → visual polish. No fake success, dead buttons, mock persistence, local-only posted receipts, invented financial figures or cosmetic-only repair.

## 1. Resume the existing PR; never restart

Before every session:
1. Fetch live PR #129 metadata; verify open/unmerged state, head/base branch and exact `head.sha`.
2. Inspect branch history, tree, working tree/diff and latest CI for that exact SHA.
3. Read `IMPLEMENTATION_CHECKPOINT.md`, `IMPLEMENTATION_STATUS.md`, `RELEASE_CHECKLIST.md`, `AI_HANDOVER/RESUME_STATE.md`, `AI_HANDOVER/WORK_CHECKPOINTS.md`, current unit checkpoints, known issues and module-test matrix.
4. Reconcile live branch HEAD with the checkpoint. Old SHAs and historical app versions do not override the live state.
5. Resume at the first incomplete UNIT. Do not repeat completed work without evidence of regression.
6. Work only on the existing PR #129 branch. Never create a parallel app/repository/PR, force-push, reset destructively, discard commits or overwrite unknown work.
7. Keep PR #129 Draft/unmerged until Owner release gates are met.

## 2. Verified baseline snapshot — 1 January 2027

At the time of this verification:
- PR #129 Open / Draft / Unmerged.
- Head branch `work/pac-complete-implementation-20261227`; base `work/prime-auto-care-2.22.3-release`.
- Live head `ec9f2581190dd411da91a64f63f634be94678efa`.
- Latest application source SHA `6e1e2aa6306264ca550c257df22816d3995c8acc`; six later commits were documentation-only.
- Application version in latest source checkpoint: 2.22.20; Android package `com.washdesk.carwash.v53`.
- PR-head CI: installer #1687 SUCCESS, website #741 SUCCESS, Local AI/PostgreSQL #353 SUCCESS. CI is not physical UAT or production transaction verification.
- Functional control inventory: 667 rows; all 667 NOT TESTED; zero physically accepted.
- Inspected customer profile has Add Vehicle and a loyalty toggle, but no vehicle Edit/Remove handlers/actions.
- Inspected purchase form writes one product per purchase record; it is not the required multi-line purchase voucher.
- Last recorded production read-only checkpoint reports customer-payment table and collect/reverse RPCs absent. Recheck securely; never bypass backup/restore/staging/security/Owner approval gates.
- Previously recorded APK is debug-signed and EXE unsigned. Inspect exact latest workflow artifacts and signatures before distributing; never reuse historic hashes for newer builds.

This is a dated snapshot, not a substitute for live verification.

## 3. Product and architecture preservation

Preserve all four existing products: Android APK, Windows EXE, main website and booking website. Inspect actual code/frameworks first. The current architecture includes a shared HTML/JavaScript app, Capacitor Android packaging and Electron Windows packaging. Do not assume a new native Kotlin/Java UI or rebuild from scratch.

Android must be touch-first and keyboard-safe with reliable back/dialog/navigation behavior. Windows must be a proper resizable desktop interface with mouse/keyboard support, focus order, readable tables and useful search/sort/filter actions. Keep business rules and persisted results aligned across clients.

Preserve Supabase/auth/RLS, integrations, URLs, service IDs/prices, customer/vehicle/invoice/payment/booking/inventory/purchase/expense/staff records and history. No reset, truncate, overwrite or fabricated production data. No new 3D/Three.js module is authorized; retain restrained performance-safe visuals.

## 4. TallyPrime-informed accounting workflow benchmark

Adapt documented TallyPrime patterns; do not copy code, brand assets or pixel-perfect UI:
- Purchase goods/services: https://help.tallysolutions.com/purchase-goods-services/
- Bill-wise payment/receipt allocation: https://help.tallysolutions.com/allocate-bills-for-payments-or-receipts/
- Create stock item: https://help.tallysolutions.com/india-vat-stock-item-tally/
- Stock item management and units: https://help.tallysolutions.com/stock-item-management-tally/
- Voucher actions: https://help.tallysolutions.com/keyboard-shortcuts-tally-prime/

Required patterns: one purchase voucher with multiple stock-item lines and supported service/expense ledger lines; create missing masters in context; one receipt allocated across several invoices with a visible FIFO/manual preview; distinguish remove-line, cancel, reverse/correct and permanent delete; reports drill down to source vouchers.

## 5. P0 invoice payments and combined customer collection

### Later payment against an existing invoice
- Open existing unpaid/part-paid invoice or customer profile; create a separate receipt linked to invoice/customer.
- Show original invoice total, initial payment, later receipts, valid reversals/refunds, net paid and due.
- Capture amount, date, mode, reference and note.
- Never rewrite issued invoice source total because of a later payment.
- Use the canonical authenticated Owner-only backend/RPC. Missing production objects must fail closed: no local-only receipt and no success notice.
- Use idempotency across retries; double-click/network failure cannot create duplicate receipt.
- Refresh invoice, customer, history, cash/bank, dashboard and reports from confirmed canonical state.

### Combined outstanding collection
Customer Profile → Collect Outstanding Payment Together:
1. Show all open invoices with invoice number/date/vehicle/original amount/paid/current due.
2. Show combined outstanding and received-now amount.
3. Default FIFO allocation by the approved deterministic rule (due date, then invoice date, then stable ID); show per-invoice preview.
4. Allow Owner manual allocations; reject negative/excess allocations.
5. Save one receipt header with allocation rows atomically and idempotently.
6. Allocation sum must equal receipt amount unless a separately supported and labelled unapplied customer advance is used.
7. Reverse receipt and allocation rows exactly once; retain history.
8. Refresh all invoice/customer/cash-bank/report values.
Example: ₹2,650 due − ₹2,000 received = ₹650 remaining. Old debt is not added to a new invoice total.

## 6. Multi-item purchase voucher

One purchase must contain one supplier/header (supplier, supplier invoice/ref, date, terms, due date, narration/payment details) and N item/service/expense lines. A single Save persists one header and all lines.

Each line requires stable ID, product/ledger reference, description snapshot, quantity, purchase unit, explicit conversion factor, base quantity, cost, approved discount/tax and line amount. Add/remove/reorder/search/select/duplicate actions must work. Removing a draft line is not deleting the posted voucher.

Fixture (do not overwrite live prices):
| Item | Qty | Unit | Cost | Total |
|---|---:|---|---:|---:|
| Shampoo | 2 | Bottle | ₹250 | ₹500 |
| Microfiber Cloth | 6 | Piece | ₹80 | ₹480 |
| Polish | 1 | Bottle | ₹450 | ₹450 |
| Air Freshener | 3 | Piece | ₹100 | ₹300 |
| Cleaning Brush | 2 | Piece | ₹120 | ₹240 |
| Detergent | 1 | Pack | ₹350 | ₹350 |
| **Total** | | | | **₹2,320** |

One voucher with six lines is expected, not six purchases. Recalculate line, subtotal, grand total, stock quantity/value, supplier payable and reports whenever a row changes.

### In-context stock item/unit creation
- Show + Create Item in selector; compact modal preserves header and every existing row.
- Capture name, group, SKU where applicable, unit/base unit and stock settings.
- Detect duplicates; require valid explicit conversion (e.g., 1 Box = 12 Pieces). Never infer unrelated unit equivalence.
- Save master and return to the same purchase line with new ID selected.
- Do not add opening stock for stock received by this purchase.
- Keep existing costing method; never silently rewrite historical valuation.
- One transaction/RPC posts header, lines, stock movements, supplier payable and initial payment atomically; rollback all on failure.
- Existing single-item history remains readable through a backwards-compatible adapter/migration. Do not destructively reinterpret old rows.

## 7. Purchase edit, cancel, permanent delete and payment correction

Keep actions distinct: remove draft line, edit purchase, cancel/reverse posted voucher, stock correction, permanent delete.

Owner-only permanent delete is required for mistakes only when safe:
- Draft/unposted with no dependencies: delete header/children atomically with Owner confirmation and audit.
- Posted but unused identifiable stock: reverse exact quantity/value if permitted by audit model and dependencies.
- Later receipt/consumption/adjustment/transfer: never cascade-delete. Show dependent rows and guide stock reconciliation/compensating movement.
- Supplier payment: preserve original posted payment; reverse/reallocate with linked correction; reconcile cash/bank/supplier balance.
- Do not use generic legacy-verification as a delete prerequisite. Identify the precise dependency and a usable next action.
- Enforce Owner privilege server-side/RLS/RPC, not UI alone.
- Record actor, timestamp, reason, original IDs and reversal/dependency references.

## 8. Customer Vehicle Edit / Remove / Restore (new requirement)

In Customer Profile → Vehicles, retain Add and add Edit, Remove and Restore controls.

### Edit
Allow editing registration number, vehicle name/make/model, class/type, region/country and supported metadata. Keep stable vehicle ID. Normalize plate using existing helper; reject duplicate active normalized numbers while excluding the current ID. Capture actor/time/reason and before/after values for material changes. Do not rewrite historic invoice/booking snapshots. Do not transfer a vehicle to another customer implicitly.

### Remove/archive
Remove means no longer active for that customer, not destructive database DELETE. Ask a reason: sold, ownership changed, incorrect plate/name, duplicate, no longer serviced, other. Confirm exact vehicle. Store inactive/archive state, actor, time, reason and stable ID. Preserve invoice/payment/booking/job/service/loyalty history. Exclude inactive vehicles from new bill, booking, quick-select and loyalty flows; provide an archived/history view. Restore must be possible if no active duplicate exists.

### Permanent deletion
Separate and Owner-only with explicit second confirmation/reason. Permit only if database-side dependency checks prove no invoice/payment/booking/service/job/loyalty/audit/protected references and retention policy permits. If dependencies exist, block hard deletion and show exact references; archive instead. Never cascade-delete financial/history rows.

### Sync/security
Enforce Owner authorization server-side. Use version/updatedAt/tombstone semantics so stale devices cannot resurrect archived vehicles. Handle concurrent edits safely and sync to every authorized client.

### Tests
VEH-01 plate edit/stable ID/audit; VEH-02 model/type/region and historic snapshots; VEH-03 duplicate plate rejection; VEH-04 self-exclusion; VEH-05 sold vehicle archive; VEH-06 history retention; VEH-07 restore; VEH-08 restore conflict; VEH-09 actor/time/reason sync; VEH-10 permanent delete blocked by invoice; VEH-11 blocked by booking/payment/job; VEH-12 allowed only when truly unreferenced and retention permits; VEH-13 non-Owner server denial; VEH-14 retry/concurrent edit/stale tombstone; VEH-15 Android and Windows flow + unchanged financial reports.

## 9. Staff, attendance, payroll and advances

- Attendance events: Morning/Check-in, Lunch-out, Lunch-in, Evening/Check-out. Select one or several staff. Save first; generate individual WhatsApp-ready messages from actual saved timestamp in Asia/Kolkata.
- Opening WhatsApp is not sending. States must distinguish DRAFT, OPENED_IN_WHATSAPP, OWNER_CONFIRMED_SENT, SKIPPED and FAILED.
- Staff Advance quick action records employee, amount, date/time, mode/reference and note.
- Register shows opening, issues, cash/online recoveries, salary offsets, reversals/adjustments and closing balance by employee/date/month.
- Advance closing = opening + new advances − recoveries − valid adjustments/reversals, following approved sign convention. Never double-count as expense.
- Preserve payroll go-live and opening-balance rules. Prorate monthly salary by actual calendar days; Present 100%, Half 50%, Absent/Unmarked 0%; unmarked is not present. Do not carry one month's negative salary payable into another month.

## 10. Expenses, Cash Out, reports and Business Assistant

- Expenses: add/edit/correct/void with reason, permission and audit; retain history.
- Cash Out Ledger is a source-linked projection (date/time/category/amount/mode/account/note/source reference), not a duplicate independent posting.
- Prevent duplicate counting of purchases, salary, advances, expenses and receipts.
- Daily/monthly/custom reports, month navigation, PDF and supported spreadsheet export; reconcile to exact source rows and date/time filters.
- Business Assistant answers only from authorized real data, identifies period/scope and remains read-only unless a specific Owner-authorized transactional action exists. No invented amount or success.
- CRM/AI messaging respects consent, RLS, Owner approval and configured provider credentials. Draft is not delivery.

## 11. Functional audit and platform parity

Audit all visible controls, generated elements, cards, links, forms, search/filter/sort, modal actions, save/edit/delete/cancel, payment, scanning, print/PDF/share and backend mutation. Inventory was 667 rows at this snapshot; recount and add stable IDs for newly created controls. Record selector, expected outcome, Android result, Windows result, persistence/refresh result, evidence, status and related commit.

PASS requires an actual complete user workflow and saved/queryable state. Source assertions or a successful APK/EXE compilation are not functional acceptance. Compare Android and Windows actions side by side and verify database state.

## 12. UNIT/checkpoint protocol — mandatory

For each UNIT: inspect current head/dependencies; specify acceptance tests; use disposable/staging records; implement only a bounded scope; run focused tests, lint/type/format and platform builds as relevant; verify persisted state; commit to the existing branch; push if connected; update `IMPLEMENTATION_CHECKPOINT.md`, `IMPLEMENTATION_STATUS.md`, `AI_HANDOVER/RESUME_STATE.md`, `AI_HANDOVER/WORK_CHECKPOINTS.md` and audit matrix; record SHA, changed files, exact test outcome, untested items, worktree/push status, failures and next UNIT.

Offline: preserve changes and create local commit when safe; mark `COMMITTED_LOCAL_NOT_PUSHED`. Do not claim background progress after the session ends.

Proposed sequence (check existing logs for collisions before assigning):
- UNIT-012: integrate Owner directives and specify vehicle management (documentation).
- UNIT-013: customer vehicle Edit/Remove/Restore, server authorization, audit/tombstone sync and tests.
- UNIT-014: backwards-compatible multi-line purchase data model/migration/test fixtures.
- UNIT-015: multi-line purchase UI, calculations and atomic save.
- UNIT-016: in-context stock item/unit create without losing draft.
- UNIT-017: supplier payments, purchase edit/cancel/delete dependency flow.
- UNIT-018: later invoice payment and idempotent receipt verification.
- UNIT-019: combined customer FIFO/manual collection.
- UNIT-020: create service inside New Bill preserving draft.
- UNIT-021: attendance-generated WhatsApp messages and sent-state audit.
- UNIT-022: Staff Advance Register and payroll reconciliation.
- UNIT-023: expenses/Cash Out/report reconciliation.
- UNIT-024: Business Assistant/CRM/offline/online acceptance.
- UNIT-025 onward: full control audit, Android/Windows parity, signing and release acceptance.
Check existing checkpoint/work log first; never reuse an assigned number or renumber history.

## 13. Production and release safety

No production schema/data/function change without Owner-approved full backup, SHA-256 and row-count validation, isolated restore rehearsal, staging migration test/hash, RLS/security review, rollback plan and explicit Owner approval reference. Do not bypass fail-closed migration gates. No live customer test data or destructive tests.

Never install debug APK over production without signer compatibility proof; never clear app data to make a test install. Verify signer fingerprint. Keep signing material outside source control. State unsigned EXE clearly. No production deployment promotion or provider activation without approval.

## 14. Definition of done

- Later invoice partial/full payment and reversal reconcile.
- One customer receipt allocates across multiple invoices; ₹2,650 − ₹2,000 = ₹650.
- One multi-line purchase with six rows works; in-context item/unit creation retains draft.
- Purchase edit, stock valuation, supplier payable, safe delete and dependency correction work.
- Customer vehicle edit/remove/restore and dependency-aware permanent delete work.
- Staff attendance, advances, payroll and expense ledger reconcile.
- PDFs/Excel match source ledgers.
- Business Assistant uses real authorized data.
- All required Android/Windows workflows pass device UAT or blockers are explicitly documented.
- APK/EXE artifacts match an exact source commit and include hashes/signing truth.
- Each UNIT has durable commit/checkpoint.
- PR #129 remains unmerged until Owner release approval.

**Next coding agent:** read this file and all accounting/vehicle/checkpoint documents. Fetch live PR head, compare with checkpoint, start at first incomplete UNIT and implement/test actual workflows. Do not substitute another progress report for implementation.
