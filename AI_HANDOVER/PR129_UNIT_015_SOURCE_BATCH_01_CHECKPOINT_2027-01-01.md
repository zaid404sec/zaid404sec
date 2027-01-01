# UNIT-015 SOURCE BATCH 01 — RESUME CHECKPOINT
Date: 1 January 2027
Repository: \`zaid404sec/zaid404sec\` · PR #129 · branch \`work/pac-complete-implementation-20261227\`

## Git checkpoints
- UNIT-015 start checkpoint: \`db08edcd6ab53d2625fef73b55c57743477b0fed\`.
- First multi-line form/model batch: \`2b222685189d5223293cf682e01e867aefdb5bb6\`.
- Audit inventory and UTC due-date correction: \`1753ee626c3f68900507e5b492915a363453c758\`.
- This is the latest source head; verify PR #129 before every new write. Never reset/force-push.

## Files changed
- \`car-wash-erp/index.html\`: new multi-line create form; existing legacy edit form retained; dynamic row add/remove; per-line preview; one parent ID and stable row IDs; one plan per line; inventory weighted-average update; one Owner-online \`commitPurchaseMutation\`; retry retains same IDs; duplicate parent/movement collision fails closed.
- \`car-wash-erp/src/purchase-model.mjs\`: \`buildPurchaseStockMovementPlan\` derives one stable append-only movement per embedded v2 line.
- \`car-wash-erp/scripts/pac-purchase-model-regression.mjs\`: six-line ₹2,320 stock plan assertions plus source checks for UI, movement plan, atomic commit, rollback and stable retry.
- \`docs/functional-audit/button-inventory.csv\`: 19 new source controls recorded (4 buttons, 1 form, 12 inputs, 2 selects), raising the source inventory from 697 to 716. All 19 new entries remain NOT TESTED.

## Review correction
The first UNIT-015 CI attempt exposed the correct inventory-count guard: source contained 19 additional controls while the inventory still had 697 records (expected 716). The correction appended those exact controls; the expected count was not lowered. The initial draft also referenced a nonexistent global \`addDateDays\`; it was replaced with local UTC-safe \`plusDays\` logic and a regression assertion.

## Verification status at checkpoint
- Source commits and GitHub branch writes succeeded via compare-and-swap (\`force:false\`).
- The first installer validation on \`2b222685...\` failed only at the functional-audit count gate; this is corrected in \`1753ee626...\`.
- A fresh exact-head CI result for \`1753ee626...\` is NOT YET VERIFIED in this checkpoint.
- No APK/EXE was built from UNIT-015 source yet. UNIT-014 artifacts must not be represented as including the new form.
- The new 19 controls are all NOT TESTED; source inventory is not physical acceptance.

## Next action
1. Verify PR #129 is still at \`1753ee626...\`.
2. Re-run/check installer \`npm run validate\`; ensure functional inventory reports 716 and the purchase model/UI regression passes.
3. Inspect any failures from exact-head Android/Windows/Website/Local AI workflows; fix forward in small commits.
4. Only after CI passes, download the new Unit015 APK/EXE, inspect package/version/signing and calculate SHA-256.
5. Update this checkpoint with the tested app SHA, artifacts, hashes and CI run IDs. Continue later units only after Unit015 passes.
