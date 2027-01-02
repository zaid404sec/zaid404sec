# UNIT-016 FINISH CHECKPOINT — Draft-safe inventory item creation
Date: 1 January 2027
Repository: zaid404sec/zaid404sec
PR: https://github.com/zaid404sec/zaid404sec/pull/129 — OPEN / DRAFT / UNMERGED
Branch: work/pac-complete-implementation-20261227
Base: work/prime-auto-care-2.22.3-release
UNIT-016 source commit: a6cf4a718243dd5a6f2ecec6786df40453329dbd
UNIT-016 start/checkpoint commit: b65f11617e514c1e125e3590ce53a10317c0a2da
UNIT-016 source rollback anchor: a5688ff816bd1eeaaff1f5102bb863988f8d8123
App: 2.22.20 · Android package: com.washdesk.carwash.v53 · versionCode 22220
Tested PR merge checkout SHA: 244467a85962cf322500ad4504b508dfe195fe6e (same source head a6cf4a718243dd5a6f2ecec6786df40453329dbd and version on both platform builds)

## Unit outcome
UNIT-016 source code and automated integration/regression are complete for this bounded batch. The multi-line Purchase item selector now provides + Create Item on every row. A compact Owner-only flow preserves the complete current voucher, stable row IDs and focused line; validates normalized active item/SKU duplicates; stores explicit purchase-unit conversion factors; allows a stock-tracked or non-stock-tracked item; and saves the new master through the existing canonical Owner online commit with snapshot rollback on failed confirmation. On successful confirmation it restores the original Purchase and selects the new stable item ID on the original row. New item creation initializes quantity 0, opening quantity 0 and cost 0. Non-stock-tracked lines remain in the supplier voucher total but do not create stock movements or change stock quantity/value.

This is source/automated-CI acceptance only. It is not physical Android/Windows acceptance or a live Owner purchase transaction.

## Changed files
- `car-wash-erp/index.html` — draft capture/restore, in-context create modal, row selection, explicit unit map, Owner gate and canonical save/rollback path, stock tracking display and movement guards.
- `car-wash-erp/src/purchase-model.mjs` — normalized item/SKU duplicate helpers, validated item master, explicit unit map, default purchase unit, Purchase snapshot/restore helper and stock-tracking-aware movement planner.
- `car-wash-erp/scripts/pac-inventory-item-creation-regression.mjs` — model, duplicate, unit conversion, no opening stock, non-stock movement exclusion, draft restoration, Owner gate, local/cloud failure rollback and retry coverage; invokes the real source helpers/handlers in controlled isolated test dependencies.
- `car-wash-erp/package.json` — added Unit016 regression to `npm run validate`.
- `docs/functional-audit/button-inventory.csv` — added 15 stable controls, all N/T on both platforms.

## Tests and exact-head CI
- Installer workflow #1735 / run 53156632873: SUCCESS — Android APK, Windows installer, Edge Function type-check and full release/source/handover packaging jobs all completed successfully. https://github.com/zaid404sec/zaid404sec/actions/runs/53156632873
- Public website workflow #789 / run 53156632864: SUCCESS — website 3D/link validation and read-only live public booking smoke test. https://github.com/zaid404sec/zaid404sec/actions/runs/53156632864
- Local AI/PostgreSQL workflow #420 / run 53156632894: SUCCESS — disposable CRM, customer-payment FIFO/idempotency/reversal/Owner RLS, vehicle archive fail-closed and local worker isolation tests. https://github.com/zaid404sec/zaid404sec/actions/runs/53156632894
- Android and Windows CI both executed `npm run prepare:assets && npm run validate`. The exact log includes: `PASS: UNIT-016 draft-safe item creation model, normalized duplicates, explicit conversion, zero-opening-stock, non-stock movement suppression, draft restoration, Owner gate and canonical-save rollback/retry.`
- The CI app validation also reported `PASS: inline application JavaScript syntax`, purchase correction/model regressions, backup, CRM, customer payment, vehicle, payroll, reporting, booking and website regressions. Android package metadata and native WhatsApp plugin registration were verified from compiled DEX/manifest.
- Website/API checks were read-only. Local AI database tests used disposable PostgreSQL. No production transaction, migration, database write, deployment, external customer message or merge was performed.
- The offline extracted-source environment previously could not complete full local `npm run validate` because it lacked installed esbuild/generated bundles. This limitation is superseded for code validation by the successful exact-head Actions runs, which installed dependencies and passed the full chain.

## Build artifacts from the same tested source
### Android APK
- Artifact: [WashDesk-Android-APK](https://github.com/zaid404sec/zaid404sec/actions/runs/53156632873/artifacts/18408956134), artifact ID 18408956134.
- Inner APK: `Prime-Auto-Care-2.22.20.apk` / `app-debug.apk` in raw build artifact; 57,876,219 bytes.
- SHA-256: `278666a4bbdbe71cd50a935b467f779cde30fe195d9f189e77090bee6fff4043`.
- Package `com.washdesk.carwash.v53`; versionName 2.22.20; versionCode 22220.
- Signing: DEBUG. CI explicitly states the production release keystore secrets are absent. Do not install over the existing Owner app or use as an in-place update.

### Windows x64-target installer
- Artifact: [WashDesk-Windows-Installer](https://github.com/zaid404sec/zaid404sec/actions/runs/53156632873/artifacts/18408802471), artifact ID 18408802471.
- Inner file: `Prime-Auto-Care-Setup-2.22.20-x64.exe`; 107,755,150 bytes.
- SHA-256: `b6ab99c7246e5a614087eb7bffe1e17c2bac7c0c2f1038670942dc2dea67dcd0`.
- Electron Builder log: NSIS target `x64`. The NSIS setup bootstrap is PE32/i386, while it packages the x64 Electron app target. Authenticode signing was skipped because no publisher certificate is configured. Installer is unsigned.
- Separate split artifacts: part 1 ID 18408687648 (artifact digest `b249c6d951e54c8406174a3fffb9cbe10afef75ebe9f8d7cd5e75fcaba4098dc`); part 2 ID 18408827333 (artifact digest `b975aad0d2e47fa03d1d393512e5932e34287a1cc1d28b8485aa3f6b82258d3b`).

### Full source / package / handover
- Full release package artifact ID 18408463433; artifact ZIP digest `b681f9cadbf30529eed008c9e374cebc08a698d0ba7c216430ad5631b8ffc77f`. The nested standalone full release archive was inspected: 139,995,782 bytes; SHA-256 `2cb7a9fd1bfdde6631aff2604d3b9f7461fcc8e71d8330e37d9ab8390acb02ea`.
- The nested release manifest records PR head `a6cf4a718243dd5a6f2ecec6786df40453329dbd`, the shared build checkout SHA above, app version/package, Android debug signing, and both inner binary checksums. Its `SHA256SUMS.txt` matches the inspected APK and EXE byte-for-byte.
- Source archive artifact ID 18408133265; artifact ZIP digest `599d7d570deb99cba9846b23e68911e4c38490fde39834c4047d41b9b9c060e7`.
- Complete project handover artifact ID 18409435619; artifact ZIP digest `1aca55f204160dcb4f7e5a3bb269f466baba79404538f3b2f517c2443837a1df`.
- Local AI setup artifact ID 18408312449; artifact ZIP digest `213bbed3bfc1145e43ecdb202bdab557c4cbd184062e582280dba141edf1486b`.
- These GitHub artifacts expire under GitHub artifact retention settings; retain the downloaded copies or regenerate from a later source head.

## Functional-control inventory
- CSV contains 731 unique declared controls.
- Status: 731 NOT TESTED.
- Android: 731 NOT TESTED.
- Windows: 726 NOT TESTED; 5 Android-only dock controls marked N/A.
- Physically accepted: 0.
- The 15 new Unit016 controls are all NOT TESTED. CI/source evidence does not change physical UAT status.

## Still not tested / blocked
- Owner physical Android install and touchscreen workflow; Owner physical Windows install/upgrade/data preservation.
- Real Owner online creation of an inventory item, reopen/refresh persistence, multi-line purchase post, stock movement query, supplier payable/report reconciliation, retry after lost acknowledgement and second-device consistency. These remain staging/Owner UAT; do not use live production business data for synthetic testing.
- Unit015 real purchase save and ledger/cross-device acceptance remain open and must be carried into later UAT.
- Original Android production keystore / matching signer: BLOCKED. Debug APK is not safe as an update.
- Windows Authenticode certificate: BLOCKED. Installer unsigned.
- Firebase config/server sender credentials: BLOCKED for closed-app push.
- Owner-approved backup archive/hash/counts, isolated restore and approval: BLOCKED before migrations or production writes.
- Turnstile/site and CRM provider credentials, local Evolution session, Meta/Instagram approvals/consent: external provider work remains blocked/inactive.
- Invoice and outstanding PDF reference samples and two reference videos: unavailable for exact template/visual parity checks.
- Vercel project linkage/approval for preview and production deployment: not done.
- The two original source directives `SOURCE_FUNCTIONAL_ACCOUNTING_DIRECTIVE.md` and `SOURCE_UNIFIED_UI_UX_DIRECTIVE.md` were not present in the recovered source/handover archives; do not infer their missing content.

## Next development unit
**UNIT-017 — supplier payment, v2 purchase edit/cancel/delete and dependency-aware correction.**
Inspect existing supplier payment ledger functions, Purchase details UI, purchase model, stock movement and valuation rules, snapshot commit and all report/export/sync consumers before editing. Preserve v1 legacy paths and posted history. Do not enable v2 supplier payments/edit/cancel/delete until every line-aware stock/payable/payment-dependency branch has regression and isolated backend/RLS tests. Do not deploy migrations or mutate production.
UNIT-015 and UNIT-016 live Owner persistence remain UAT tasks throughout.

## Git / rollback
- UNIT-016 start commit: b65f11617e514c1e125e3590ce53a10317c0a2da.
- UNIT-016 implementation commit: a6cf4a718243dd5a6f2ecec6786df40453329dbd.
- This document and related status refresh are a documentation-only follow-on commit; re-fetch live branch before rollback or new source edits.
- If a verified source regression requires rollback, create a forward revert commit for a6cf4a718243dd5a6f2ecec6786df40453329dbd only (after checking current dependencies); preserve the UNIT-016 start checkpoint and all history. Never reset, delete history or force-push.
- PR #129 remains Draft/Open/Unmerged. No production database change, deployment, provider activation or PR merge was performed.


---

# UNIT-016 START CHECKPOINT (preserved)

# UNIT-016 START CHECKPOINT — Draft-safe inventory item/unit creation inside Purchase
Date: 1 January 2027
Repository: zaid404sec/zaid404sec · PR #129
Branch: work/pac-complete-implementation-20261227
Verified start head / rollback anchor: a5688ff816bd1eeaaff1f5102bb863988f8d8123
Application baseline: 2.22.20 · Android package com.washdesk.carwash.v53
Previous unit: UNIT-015 source/model + CI batch committed; runtime persistence acceptance remains open.

## Scope
Implement in-context inventory item creation from each item selector in the multi-line Purchase form. Preserve the exact current purchase draft (header, voucher ID, createdAt, all line IDs/values/selections, focus and retry IDs). After confirmed create, update the current row's selected item ID, refresh all selector options and return the user to the same draft. No opening stock is created by the item-master action. Purchase posting alone creates stock movement/quantity/value.

## Source/dependency inspection completed
- `car-wash-erp/index.html`: `addMultiLinePurchaseForm`, `addProductForm`, `commitPurchaseMutation`, `snapshotDatabase`, `restoreDatabase`, `recordStockCorrectionMovement`, `inventory`, `stockTable`.
- `car-wash-erp/src/purchase-model.mjs`: purchase lines, explicit unit conversion and stock movement planner; browser bundle emitted by `scripts/prepare-assets.mjs` as `purchase-model.bundle.js`.
- `car-wash-erp/scripts/pac-purchase-model-regression.mjs`, `pac-purchase-correction-regression.mjs`, `pac-functional-audit-regression.mjs`; audit CSV at `docs/functional-audit/button-inventory.csv`.
- Current product master fields: id/name/sku/category/unit/qty/stockOpeningQty/minQty/cost/sellPrice/taxRate/hsn. Existing products default to stock-tracked for backwards compatibility.
- `save()` persists locally and schedules asynchronous cloud push; for a purchase-master mutation this unit will use the stricter existing `commitPurchaseMutation(snapshot,label)` path, requiring online Workspace Owner plus explicit `syncNow() === true`; failure restores the snapshot.
- Purchase selector currently has a free-text purchase unit and explicit base-unit conversion factor. Model line IDs and purchase voucher ID are stable across retry.

## Acceptance tests
1. Valid name/category/base unit; optional SKU normalized and unique among active items.
2. Duplicate active normalized item name or SKU is rejected without creating a second master; return the existing item selected on the target line.
3. Archived duplicates do not block a new active item; stable IDs are not reused.
4. Supported purchase units are stored with explicit positive base-unit factors; duplicate unit labels/conflicting factors are rejected. Base unit maps to factor 1.
5. New item starts with qty=0, stockOpeningQty=0 and no stock movement; no historical quantity/cost is rewritten.
6. Stock-tracked and non-stock-tracked masters are represented explicitly; non-stock-tracked lines do not post stock movements or quantity/value.
7. Create form cancellation/back/close returns to the same Purchase draft without losing header, row IDs, values, or selection.
8. Successful create returns to the same focused line and selects the newly created stable ID, default unit and explicit conversion factor.
9. Owner-only/offline/cloud-unavailable/local-save/cloud-ack failure paths fail closed and preserve the Purchase draft; retry retains the same item and voucher/line IDs.
10. Purchase-model, handler-integration, purchase-model, backup, functional inventory and full validation tests pass; Android and Windows build jobs validate the same PR head. Physical UAT remains NOT TESTED.

## Planned bounded files
- `car-wash-erp/index.html` — item-create modal, state-safe return path, selector options, non-stock item preview, inventory display.
- `car-wash-erp/src/purchase-model.mjs` — pure item-master validation/normalization/duplicate/unit helpers and stock-tracking-aware movement plan.
- `car-wash-erp/scripts/pac-inventory-item-creation-regression.mjs` — pure model, duplicate, no-opening-stock, conversion, retry/failure and real-source integration assertions.
- `car-wash-erp/scripts/pac-purchase-model-regression.mjs` and `package.json` — stock movement semantics and validation chain.
- `docs/functional-audit/button-inventory.csv` — append every newly declared control with truthful NOT TESTED states.

## Safety / rollback
No production database writes, DDL, migrations, deployment, external messages or PR merge. New item save is blocked unless an authenticated online Workspace Owner cloud session is available. Never reset or force-push. If a Unit016 source batch regresses, make a forward revert commit of that batch only, retaining this start checkpoint and all existing history. The start rollback anchor is a5688ff816bd1eeaaff1f5102bb863988f8d8123.
