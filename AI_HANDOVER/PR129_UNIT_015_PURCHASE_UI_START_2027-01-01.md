# UNIT-015 START CHECKPOINT — Multi-line Purchase UI and Atomic Save
Date: 1 January 2027
Repository: \`zaid404sec/zaid404sec\`
PR: [#129](https://github.com/zaid404sec/zaid404sec/pull/129)
Branch: \`work/pac-complete-implementation-20261227\`
Start head: \`fdbef4a95dc4fcbabc896c0561287581c5185763\`
App source baseline: \`3ee2d092a3838089f1086f79f7afe13b3db2f60e\`
Previous unit rollback: UNIT-014 start base \`0bb82f94b362cac3149f5521d1d9ea1afab64ef8\`.

## Scope from the committed Master Execution Directive
- Create one supplier purchase voucher with multiple inventory lines and a single Save.
- Calculate each line and parent total in integer paise through \`PrimeAutoCarePurchaseModel.buildPurchaseV2Parent\`.
- Post a stable append-only stock movement for every line within the same local snapshot and single Owner cloud synchronization.
- Keep the old one-line purchase edit path backward-compatible.
- Keep v2 editing, cancellation, permanent deletion and supplier payment/correction/reversal disabled until UNIT-017.
- UNIT-016 is reserved for creating inventory items/units in context while preserving the draft; no such feature is added here.
- No production database migration, destructive test, production deploy or release promotion.

## Existing architecture verified at start
- Existing \`addPurchaseForm\` created a scalar one-product purchase and appended a single \`stock_purchase_<purchase>_<product>\` movement.
- \`recordStockCorrectionMovement\` supports stable movement IDs, product ID, quantity delta, value delta and source ID; duplicate IDs are accepted only when all fields match.
- \`snapshotDatabase\` / \`restoreDatabase\` cover the complete local database snapshot.
- \`commitPurchaseMutation(snapshot,label)\` requires an online Workspace Owner session, saves one canonical snapshot, calls \`WashDeskCloud.syncNow\` once, and restores the snapshot if save or cloud confirmation fails.
- \`reconcileStockLedger\` derives stock from stable stock movement rows; each line movement must therefore be unique and appended exactly once.
- \`buildPurchaseV2Parent\` and \`readPurchaseLines\` live in the new model module and are bundled for the browser.
- Purchase model is stored as one top-level parent in \`purchases[]\`, with embedded child \`lines[]\`; no independent child-table merge is permitted.

## Acceptance plan
1. Two or more editable rows with product, purchase unit, explicit base-unit conversion factor, quantity and unit cost.
2. Add/remove row controls; minimum two rows; no hidden/inactive inventory item accepted.
3. Supplier/date/terms/due/reference/note on one voucher parent; all totals reconcile in paise.
4. The six-line ₹2,320 fixture accepted by model and UI-level tests.
5. One stable parent ID, unique child IDs, deterministic \`stock_purchase_<parent>_<line>\` movement IDs.
6. Stock quantity/value movements posted for every line, including multiple lines for the same product; average product cost updated from prior stock value + all new line values.
7. One save/one cloud sync only; any invalid line, local save failure or cloud acknowledgement failure restores purchase rows, inventory and movements to the original snapshot.
8. A retry retains the same voucher/line IDs and must not double-count existing movements.
9. Purchase list and existing report readers display the multi-line summary and parent total.
10. Existing legacy one-line create/edit and other legacy workflows remain unchanged.
11. CI validation, Android/Windows builds, website and Local AI workflows are rechecked on the exact final PR head.

## Rollback protocol
- Never reset or force-push. Commit coherent batches to this branch using expected-head compare-and-swap.
- Pre-UNIT-015 start head is \`fdbef4a95dc4fcbabc896c0561287581c5185763\`; keep this and UNIT-014 commits untouched.
- For any failed UNIT-015 batch, create a forward revert commit for only that batch, verify PR head and tests, then resume from this start checkpoint.
- After each source batch, record commit SHA, changed blobs, tests, CI runs, remaining work and next action in \`WORK_CHECKPOINTS.md\` and the live resume overlay.
- The start checkpoint records the baseline only; do not mark UNIT-015 PASS until the full source/CI tests pass.

