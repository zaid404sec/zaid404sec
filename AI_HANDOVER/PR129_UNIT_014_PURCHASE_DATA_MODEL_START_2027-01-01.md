# UNIT-014 START / ARCHITECTURE CHECKPOINT — Backwards-Compatible Multi-Line Purchase Data Model

**Date:** 1 January 2027 (Asia/Kolkata)  
**PR:** #129 — Open / Draft / Unmerged  
**Branch:** `work/pac-complete-implementation-20261227`  
**Base:** `work/prime-auto-care-2.22.3-release`  
**Last tested application source SHA:** `2d26d636360b276368abb17901453a00fc7866cd`  
**UNIT-013 finish checkpoint:** `3f4601dd014b1fd221e49365fe2d2ca4d28365fd`

## 1. Exact source state inspected (read-only)

| File | Blob SHA | What it establishes |
|---|---|---|
| `car-wash-erp/index.html` | `5219c5a5bf2c7f6ea33552cd295a5d02ffadabbb` | Existing purchase UI, single-item object creation, edit/cancel/delete, stock valuation and supplier payment correction |
| `car-wash-erp/cloud-sync-setup.sql` | `d4761f76045ab50be093ff0e00e908aa3dd77333` | Purchases are one collection in the canonical JSONB workspace snapshot |
| `car-wash-erp/src/cloud-sync.js` | `7df4d825087f2cc1f5a8c4e542febe0021fcd091` | Owner-only full snapshot merge is serialized/retried and schema-gated |
| `car-wash-erp/src/report-export.js` | `a77c76b046b7200a69e59a55ab8293dd69013222` | Excel export accepts purchase rows; no line-level purchase sheet/contract exists yet |
| `car-wash-erp/scripts/pac-backup-regression.mjs` | `73ad278299370a89b0c2d8d866ebfb6084d2c636` | Device backup/restore includes the complete `purchases` array as records, but is explicitly a device-level backup, not a full cloud workspace export |
| `car-wash-erp/package.json` | `f44ccbc8612860a3808f9fc2f554f389d7a0abc7` | Existing validation command and test ordering |

## 2. Existing purchase record shape

Existing UI creates one flat purchase object per voucher with fields including:
- `id`, `date`, `supplier`, `productId`, `qty`, `unit`, `unitConversionFactor`, `baseQty`, `baseUnitCost`, `unitCost`, `total`
- `paymentMode`, `paymentTerms`, `dueDate`, `legacyOpeningPaidAmount`, parent-level `paymentHistory[]`
- `ref`, `note`, `createdAt`, `updatedAt`, cancel/correction metadata as applicable.

A new UI submit currently pushes one object to `db.purchases` and writes exactly one stock movement `stock_purchase_<purchaseId>_<productId>`. Payment records are held on the parent voucher. Supplier due is `purchase.total - verified paid-to-date`.

## 3. Existing backend sync and atomicity

- `washdesk_merge_sync(p_payload jsonb)` is authenticated/Owner-only, SECURITY DEFINER with empty search_path, and serializes on the owner workspace row.
- Its merge collection array includes `purchases` and `stockMovements`.
- `washdesk_merge_records(p_local,p_remote,p_deleted)` selects the newest whole JSONB object for each stable top-level `id` by `updatedAt/editedAt/createdAt` stamp and tie-breaks by serialized JSON. It does **not** merge nested child arrays independently.
- The server validates stock from unique `stockMovements` by `productId`; a multi-line voucher must append one stable stock movement per line/product, all inside the same canonical parent/stock snapshot commit.
- The client uses `serializeCloudWrite`, `retryTransientRpc` and the existing schema-version gate. A full parent object with an embedded lines array is atomic at the `purchases[]` record level; adding separate top-level purchase-line collection without updating the sync/RLS/backup contract would be unsafe.

## 4. Existing business safeguards that must survive

- `purchasePaidAmount`, `purchaseDueAmount` and parent `paymentHistory` treat receipts as voucher-level supplier payments; reversals remain linked/audited.
- `purchaseBaseQuantity`, `purchaseUnitFactor`, `purchaseValueAmount` and `purchaseUnitLabel` derive legacy one-line values.
- `canPermanentlyDeletePurchase` blocks deletion with payment history, later stock movements, additional source movements, invoice links or dependency/stock constraints.
- `savePurchaseEdit`, `cancelPurchase`, `deletePurchasePermanently` and `commitPurchaseMutation` currently assume one product per purchase; they must not silently execute against an unhandled multi-line voucher.
- `recordStockCorrectionMovement` / `stockMovements[]` are append-only with stable movement IDs. Do not remove or rewrite posted movements to represent multi-line edits/cancellation.
- Reports, product stock, valuation, supplier balance, payment history, daily/monthly reports, device backup/restore and full handover must all remain compatible.

## 5. UNIT-014 model decision to validate

Proposed backwards-compatible representation:
- Keep `db.purchases[]` as the only top-level canonical collection and keep one stable parent purchase ID per supplier voucher.
- Existing flat records remain untouched and are adapted at read time to one synthetic legacy line whose stable derived ID does not cause a migration write.
- New multi-line voucher parent uses a schema discriminator such as `purchaseSchemaVersion:2` and an embedded `lines[]` array. Each line has stable `id`, `productId`, a product-name snapshot, `qty`, `unit`, explicit `unitConversionFactor`, `baseQty`, `unitCost`, `baseUnitCost`, line total and its stock movement ID. Parent contains supplier/date/terms/due/reference/note, aggregate total, parent-level payment history and one updated stamp.
- Money is calculated in integer paise; line and parent totals must reconcile exactly. Quantity/base quantity uses existing stock rounding and explicit unit conversion.
- Parent/line merge is whole-parent merge under the existing stable parent ID. A stale parent snapshot can overwrite its embedded lines if its stamp wins; therefore line edit operations must first rehydrate the current canonical parent, use a monotonic parent stamp and commit through the Owner-only serialized cloud write. Do not invent an independent client-side line merge.
- Legacy flat one-line purchases must still display, edit, report, pay, correct, cancel and be eligible for deletion exactly under existing dependency rules. No silent rewrite/migration of legacy records merely for display.
- For multi-line parents, legacy scalar `productId/qty/unit/unitCost/baseQty` fields must not be misused by old code; introduce line-aware guards/adapters. Until UNIT-015/017 safely updates those flows, new multi-line UI must remain disabled.

## 6. UNIT-014 bounded scope (data model only)

1. Implement pure app helpers to:
   - read legacy flat purchase as a one-line view;
   - validate multi-line voucher lines, stable unique line IDs, valid product IDs, positive quantity/factor, non-negative unit price, base-unit conversions;
   - calculate line and parent totals in paise;
   - build a parent purchase snapshot with `purchaseSchemaVersion:2`, embedded lines and parent-level supplier payment history;
   - summarize a purchase as one or many lines without changing it.
2. Add direct helper regressions for legacy round-trip (no mutation), six stable line IDs, totals, conversion factors, invalid/missing/duplicate lines, and idempotent serialization. Use six fixture lines totalling ₹2,320 as acceptance data for UNIT-014/015.
3. Add a sync-model regression proving one purchase parent with all six line IDs survives the existing whole-record newest-stamp merge as one coherent object; separately preserve append-only per-line stock movement IDs.
4. Ensure existing legacy purchase edit/cancel/delete/payment handlers explicitly reject unsupported multi-line parents until UNIT-015/017 wire line-aware implementations; no accidental first-line-only financial/stock operation.
5. Do not yet change the purchase UI to display/save six lines; that is UNIT-015. Do not add production tables or migrations unless the data model absolutely requires it; the canonical JSONB parent is preferred.
6. Add backup/export compatibility tests: nested lines are included in the purchases array and restored with the parent object.

## 7. UNIT-015/016/017 dependency boundary

- UNIT-015 adds a single voucher UI with multiple item rows, one Save, six-line ₹2,320 fixture, supplier total and stock movements per line.
- UNIT-016 supports in-context inventory item/unit creation while preserving every draft line.
- UNIT-017 updates edit/cancel/delete and supplier payment dependency flows to handle every line and every movement; hard delete only when all dependencies are proven absent.
- UNIT-018/019 then expand later invoice payments and combined customer allocations; do not conflate supplier purchase payment with customer collection.

## 8. Rollback and interruption contract

- UNIT-013 remains complete at source SHA `2d26d636360b276368abb17901453a00fc7866cd`; never reset or force-push.
- This checkpoint is the read-only source map and scope boundary before UNIT-014 source changes.
- Before each file write, re-fetch PR #129 HEAD and each target blob SHA. Commit one coherent helper/test batch at a time.
- If tests fail, fix forward or create a reviewable revert commit for only that new batch. Never rewrite history or revert the vehicle unit just to fix purchases.
- If network/session stops, fetch live PR/branch HEAD, read this checkpoint and the UNIT-013 finish checkpoint, compare histories, then resume UNIT-014 from the earliest uncommitted/untested batch.

**Next action:** begin with pure helper/data-model changes and executable tests. Keep the six-line voucher UI disabled until UNIT-014 passes.
