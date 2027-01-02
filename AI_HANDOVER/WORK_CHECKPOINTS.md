# UNIT-017 START CHECKPOINT — Supplier payments and v2 purchase dependency-safe corrections
Date: 1 January 2027
Repository: zaid404sec/zaid404sec · PR #129
Branch: work/pac-complete-implementation-20261227
Verified start head / rollback anchor: 3926bb35953e0c37dc0894f9d1f011e48e5c505f
App: 2.22.20 · package com.washdesk.carwash.v53
Previous: UNIT-016 source/build PASS; real Owner UAT remains pending.

## Scope
Implement append-only supplier payment records for multi-line Purchase parents; linked payment correction/reversal; multi-line purchase edit with per-line stock compensation; safe cancel/permanent delete only when stock/payment/dependency checks prove the operation safe; exact dependency display and retained audit. Update date-wise reporting to attribute cash/online outflows to actual supplier payment dates and methods rather than the whole purchase voucher total.

## Verified source architecture
- car-wash-erp/index.html: purchasePaidAmount, purchaseDueAmount, addPurchasePaymentRecord, showPurchasePaymentHistory, openPurchasePaymentForm, applyPurchasePaymentCorrection, correctPurchasePayment, reversePurchasePayment, canPermanentlyDeletePurchase, deletePurchasePermanently, cancelPurchase, savePurchaseEdit, addPurchaseForm, addMultiLinePurchaseForm, buildDateWiseBusinessReport, daily PDF/Excel.
- car-wash-erp/src/purchase-model.mjs: buildPurchaseV2Parent, readPurchaseLines, buildPurchaseStockMovementPlan, stable line movement IDs and integer-paise totalPaise.
- car-wash-erp/src/report-export.js: daily workbook generator.
- commitPurchaseMutation(before,label) is the only permitted online Owner snapshot mutation path for purchase master/payment/stock updates. It rolls back local snapshots when server acknowledgement is not confirmed.
- Legacy single-item purchase edit/payment/cancel/delete paths remain backward-compatible and must remain unchanged.
- V2 parents keep lines[] embedded in one purchase parent; do not introduce a child table or separate merge records.

## Safety design / conservative boundaries
- Every supplier payment uses stable id, exact integer-paise arithmetic, explicit date/mode/reference/note, Owner-only online commit, append-only payment history and no double allocation. Corrections append a reversal plus linked replacement; reversal never deletes the original payment.
- Editing v2 parent reuses stable parent/line IDs where rows remain; it validates paid total does not exceed corrected total, confirms every original line movement exists exactly, blocks if any later stock movement depends on an affected product, then posts append-only old-line compensations and new-line movements with a correction version ID. One whole-parent commit and snapshot rollback.
- Cancel requires all supplier payments reversed and original movements complete. It blocks if any later movement on an involved product depends on this purchase; it never removes or rewrites original rows.
- Permanent delete only for unused, unpaid, unreferenced voucher with complete original movements and no later product stock movement; appends negative compensating movements, preserves full deletion snapshot/audit and a sync tombstone. Any payment history (including reversed) blocks hard deletion.
- Stock-tracking-off lines carry supplier value/payment history but do not affect on-hand stock or value.
- Report cash/online purchase outflow must be based on actual paymentHistory records whose payment date equals the report date. The purchase voucher total remains a purchase register value, not a cash outflow. Legacy opening paid amount has no reliable date and is excluded from date-scoped cashflow.
- No production mutation, migration, DDL, deployment, provider message or PR merge. No synthetic fixture in production.

## Acceptance / regression cases
1. V2 partial/full payment, integer paise, amount/date/method/reference/note, stable retry ID, no overpayment.
2. Payment retry when acknowledgement is uncertain uses same ID and cannot duplicate; cloud failure rolls back.
3. V2 payment correction links original/replacement, reverses original once; independent reversal has reason and is idempotent.
4. V2 edit changes multiple lines/items/units with stable IDs; paid amount cannot exceed revised total; requires exact original stock movement; blocks on later product movements with exact references; stock and weighted average reconcile; one canonical commit.
5. Cancel blocks if any payment is active, any original movement missing, or later stock dependency exists; otherwise compensates every tracked line, audit and canonical commit.
6. Permanent delete blocks any payment/audit/dependency; eligible unused voucher reverses all tracked line movements, retains before-image audit and tombstone.
7. Non-stock lines never create stock movement or quantity/value.
8. Daily cash/online outflow follows payment history date/method; voucher total is never counted twice. PDF and Excel contain supplier payment detail.
9. Legacy payment/edit/cancel/delete source and regressions remain green.
10. Focused tests + npm run validate + Android/Windows/Website/Local AI CI on exact source head. Physical Owner UAT remains NOT TESTED.

## Rollback
Start anchor is 3926bb35953e0c37dc0894f9d1f011e48e5c505f. Never reset or force-push. If a Unit017 source batch regresses, create a forward revert commit for only that batch, preserve this checkpoint and all prior history, and re-fetch current head before updating refs.

---

# HISTORICAL CHECKPOINTS (preserved below)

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

# HISTORICAL RECORDS (preserved below; newer checkpoint above takes precedence)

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


---

# HISTORICAL CHECKPOINTS (preserved below)

# AUTHORITATIVE RESUME OVERRIDE — UNIT-015 SOURCE / CI CHECKPOINT RECORDED
Date: 1 January 2027
Repository: zaid404sec/zaid404sec
PR: https://github.com/zaid404sec/zaid404sec/pull/129 — OPEN / DRAFT / UNMERGED
Branch: work/pac-complete-implementation-20261227
Base: work/prime-auto-care-2.22.3-release
PR HEAD before this checkpoint-doc update: b94538c27fa9bb565327b089cdb5201eb38303b8
Latest application source commit: 1753ee626c3f68900507e5b492915a363453c758
PR merge-ref tested by the current Actions run: dbbaaa8d68bd118813aad32455afc4d1be8102a1
Application version: 2.22.20
Android application ID: com.washdesk.carwash.v53
Current working unit: UNIT-015 — multi-line Purchase UI and atomic save.
 
## Resume decision
UNIT-015 implementation source and automated source/build validation are complete for this batch. Do NOT call the overall unit, end-to-end purchase workflow, or release accepted: actual Owner-authorized persisted save, physical Android/Windows interaction and second-device reconciliation remain NOT TESTED/BLOCKED. The durable checkpoint is this follow-on documentation commit. Next development unit is UNIT-016 (create inventory item/unit inside Purchase while retaining the draft); keep UNIT-015 runtime acceptance open and carry it into Owner UAT. Do not repeat the already committed UNIT-015 source patch.

## Verified Git history / rollback anchors
- UNIT-015 start checkpoint: db08edcd6ab53d2625fef73b55c57743477b0fed
- Initial multi-line model/UI source batch: 2b222685189d5223293cf682e01e867aefdb5bb6
- Purchase UI UTC due-date and control inventory correction: 1753ee626c3f68900507e5b492915a363453c758
- PR branch HEAD immediately before this checkpoint-doc commit: b94538c27fa9bb565327b089cdb5201eb38303b8
- Never reset or force-push. To roll back UNIT-015 source only, make forward revert commits for 1753ee626c3f68900507e5b492915a363453c758 and then 2b222685189d5223293cf682e01e867aefdb5bb6, after re-fetching HEAD and checking dependencies. Preserve the start checkpoint and all existing history. Do not use this rollback unless the Owner explicitly asks or a verified regression requires it.

## Automated verification evidence
- Installer workflow #1732, run 53147023774: SUCCESS. Android, Windows, Edge Function type-check and release-package jobs succeeded. [Run](https://github.com/zaid404sec/zaid404sec/actions/runs/53147023774)
- Public website workflow #786, run 53147023763: SUCCESS. 3D site/link checks and read-only live booking configuration smoke test passed. [Run](https://github.com/zaid404sec/zaid404sec/actions/runs/53147023763)
- Local AI workflow #415, run 53147023754: SUCCESS. CRM/customer-payment/vehicle-archive and local worker permissions were exercised in disposable PostgreSQL, not production. The gated vehicle migration correctly fails closed without Owner release evidence. [Run](https://github.com/zaid404sec/zaid404sec/actions/runs/53147023754)
- CI npm run validate includes and passed the purchase correction P1–P12 regression, UNIT-014/015 multi-line model regression, functional inventory validator (716 declarations), app validation, backup, UI/UX, CRM, customer payments, vehicle lifecycle, payroll/advance, reports and website-link regressions.
- Local focused checks rerun from the downloaded source artifact after correcting the 19 new inventory rows: pac-functional-audit-regression.mjs PASS; pac-purchase-model-regression.mjs PASS; pac-purchase-correction-regression.mjs PASS.
- A separate local full npm run validate attempt stopped at validate-app.mjs because esbuild was not installed in the extracted archive environment (ERR_MODULE_NOT_FOUND). This is not the CI result; the full validation ran successfully in the GitHub Actions build environment.
- The Android and Windows jobs check out GitHub's PR merge ref. The tested merge ref above incorporated this PR head; latest application code in the PR branch is commit 1753ee6..., with the later b945 checkpoint documentation-only.

## Artifact evidence — version 2.22.20
- Android APK artifact: [WashDesk-Android-APK](https://github.com/zaid404sec/zaid404sec/actions/runs/53147023774/artifacts/18404832711), artifact ID 18404832711. Inner APK: 57,872,127 bytes; SHA-256 9d20545bcb423c72868de464ad4d1247df2d582f3e6e66f32767fe7533b90180. CI verified package com.washdesk.carwash.v53, versionName 2.22.20, versionCode 22220. Signing variant is DEBUG; original production keystore compatibility is not established.
- Windows installer artifact: [WashDesk-Windows-Installer](https://github.com/zaid404sec/zaid404sec/actions/runs/53147023774/artifacts/18403814176), artifact ID 18403814176. Inner EXE: 107,753,209 bytes; SHA-256 b37d6157c9861c1f427ec14d9cb8d7ae58050e3e830e856798f488505219f752. x64 NSIS installer; no Authenticode signature was configured or verified.
- Android artifact ZIP digest: d12c6ea93c286b8468cb180eb17a9850e92682524fb7ccaed324c85b1a2b6316.
- Full release-package artifact ID 18404668545; artifact ZIP digest 67f051e8a14e6d2396ce0ba1cc34ded49d3d8f82e770e986b6bb0ed1237d888f.
- Artifact retention is temporary (workflow artifacts currently expire 1 April 2027). These are development candidates, not production release builds.

## Functional-control inventory correction
The audit CSV has 716 unique declared controls. Its 19 new Purchase controls had blank Android Result, Windows Result, Evidence and Status cells despite the previous checkpoint describing them as NOT TESTED. This checkpoint fills all 19 cells explicitly as NOT TESTED, with source-only evidence text. Current inventory totals: 716 Status=NOT TESTED; Android=716 NOT TESTED; Windows=711 NOT TESTED and 5 N/A (Android-only dock controls); zero physically accepted. Static handler mapping and CI do not change those statuses.

## UNIT-015 verification boundary
- Source/model regression validates the six-line ₹2,320 fixture, integer-paise totals, stable voucher/line IDs, one stock movement per line, explicit unit conversion, legacy purchase reading, whole-parent merge, retry identity and rollback guards.
- Source code uses a single Owner-online commitPurchaseMutation(snapshot,label) path after recording per-line movements. Source tests do not prove an actual server transaction was saved or reconciled in production/staging.
- Production/real Owner save: BLOCKED / NOT TESTED. No production writes, migrations, deploy, PR merge, or outbound messaging occurred.
- Physical Android UAT: NOT TESTED. Physical Windows UAT: NOT TESTED. Cross-device Owner sync: NOT TESTED. Original Android signer: BLOCKED. EXE publisher signature: BLOCKED. Closed-app FCM: BLOCKED because FIREBASE_GOOGLE_SERVICES_JSON_BASE64 is not configured.
- Never install the debug APK over the existing Owner app, uninstall the production app, or clear its data. Use a separate authorized test profile/device after signer/update plan is established.

## Architecture & Source Understanding Report (evidence-bounded)
### Runtime and package map
- VERIFIED — Shared business application is primarily in car-wash-erp/index.html, with supporting modules under car-wash-erp/src/. Key modules found include cloud-sync.js, bookings.js, communications.js, native-links.js, local-notifications.js, report-export.js, marketing-crm.js, additional-work.js and purchase-model.mjs.
- VERIFIED — Android uses Capacitor configuration in car-wash-erp/capacitor.config.json and the Android platform/build pipeline in .github/workflows/build-installers.yml. Package ID is com.washdesk.carwash.v53.
- VERIFIED — Windows uses Electron main process car-wash-erp/electron/main.cjs and car-wash-erp/electron-builder.yml; the same installer workflow builds the x64 NSIS installer.
- VERIFIED — Public website and booking code are present under car-wash-erp/website/ and Supabase Edge Function sources under car-wash-erp/supabase/functions/. Website checks run through .github/workflows/pac-public-website.yml and pages.yml. The latest workflow was read-only checks; no production promotion occurred.
- VERIFIED — Local AI/CRM package is under ai-marketing-automation/ (Docker Compose, Postgres worker runtime, n8n workflow JSON, runner gateway and owner setup scripts). Supabase functions include lead-capture, agent-webhook and local-runner-pair.
- VERIFIED — App release/regression commands are declared in car-wash-erp/package.json. Android/Windows, website and Local AI checks are separate Actions workflows.

### End-to-end workflow trace matrix
| Workflow | Verified source/data path | Access / integrity evidence | Current result / gap |
|---|---|---|---|
| Authentication / Owner / sync | index.html session/workspace checks → src/cloud-sync.js → washdesk_merge_sync → public.washdesk_sync snapshot; owner-only cloud-write migration 20261121100000_owner_only_cloud_writes.sql | Cloud merge/Owner guards and disposable backend tests exist; production policies were not re-read in this run | VERIFIED source map; production RLS and live Owner session NOT TESTED |
| Customer / vehicles | index.html showCustomer/addVehicleForm/editVehicleForm/archiveVehicleForm/restoreVehicleForm; vehicle payload in workspace snapshot; migration 20270101000100_pac_vehicle_archive_uniqueness.sql | vehicle lifecycle regression and disposable PostgreSQL migration test in CI | Source/isolated CI PASS; production migration deliberately not applied; physical sync NOT TESTED |
| Booking / notifications | src/bookings.js; supabase/functions/booking-api, booking-api-nova, prime-auto-care-booking; website/booking/; src/local-notifications.js and src/push-config.js | booking type checks and read-only availability smoke test in website/installer CI | CI checks PASS; real booking save, cross-device visibility and closed-app push NOT TESTED/BLOCKED |
| Billing / invoices | index.html saveBill/editInvoice/saveInvoiceEdits/cancelInvoice; migration 20261219120000_pac_atomic_invoice_commit.sql; invoice source records in synced workspace payload | financial regression and release validators exist | Source/regression checks PASS; live financial posting/reconciliation NOT TESTED |
| Later payment / customer collection | index.html collectCustomerOutstandingPayment; src/cloud-sync.js collectCustomerPayment; migration 20261227000200_customer_level_outstanding_collections.sql; customer-payment migration test | disposable PostgreSQL test verifies FIFO/manual allocation, partial allocation, idempotency, overpayment rejection, reversal and Owner-only RLS | Isolated backend tests PASS; production objects/receipt persistence and Owner UAT NOT VERIFIED |
| Purchase / supplier | index.html addMultiLinePurchaseForm, commitPurchaseMutation, recordStockCorrectionMovement; src/purchase-model.mjs parent/lines and movement planner | purchase model and P1–P12 regression; parent-level sync/rollback guards | UNIT-015 source/CI PASS; actual Owner cloud save and ledger reconciliation NOT TESTED. V2 supplier payment/edit/cancel/delete remains a later unit |
| Inventory / stock | index.html stock movement helpers and inventory views; line-derived stable stock purchase movements | unique movement-ID checks, purchase/cancellation regression and paise/quantity fixture | Source/CI PASS; live inventory balance reconciliation NOT TESTED |
| In-context item/unit creation | existing Purchase selector currently uses active inventory products; no verified in-context create-item workflow in UNIT-015 | Not included in UNIT-015 by scope | NOT IMPLEMENTED in current unit; NEXT UNIT-016 |
| New Bill service creation | existing service form/selector and New Bill code in index.html | no verified draft-preserving in-context service creation in current source map | NOT IMPLEMENTED; scheduled UNIT-020 |
| Staff / attendance / WhatsApp | index.html attendance handlers; src/communications.js and src/native-links.js; staff attendance messaging regression | saved event/message state helpers and source tests exist; provider handoff remains manual | Source/CI PASS; actual send confirmation/provider delivery and device flows NOT TESTED |
| Staff advances / payroll | index.html staff advance/payroll handlers; staff-advance-recovery regression and staff/report export modules | calculator/regression tests included in full validation | Source/CI PASS; real payroll/advance ledger reconciliation NOT TESTED |
| Expenses / Cash Out | index.html expense action handlers and ledger projections; expense/financial-action regressions | void/reversal/history guards tested at source level | Source/CI PASS; live ledger and report reconciliation NOT TESTED |
| Reports / exports | src/report-export.js plus index.html report views; pac-report-export-regression.mjs | date-wise source and export parity assertions included in npm run validate | Regression PASS; exported files not physically checked on Owner devices in this run |
| CRM / AI / local agents | src/marketing-crm.js; ai-marketing-automation/docker-compose.yml, postgres/*, workflows/*; Supabase lead-capture/agent-webhook/local-runner-pair | disposable PostgreSQL RLS/worker privilege tests and CRM migration checks | Local isolated CI PASS; provider credentials, consented live sends, live n8n/Ollama deployment NOT TESTED |
| Offline / backup / retry | src/cloud-sync.js, src/cloud-sync-retry.mjs, service worker sw.js, owner-cloud-backup function | backup and retry regressions included in validation | Source tests PASS; airplane-mode recovery, multi-device conflict and restore rehearsal NOT TESTED |
| Android / Windows parity | shared app source; Capacitor Android; Electron Windows; same installer workflow | both platform jobs build from same PR merge-ref revision | Build PASS; interactive parity, physical installs and data preservation NOT TESTED |
| Public websites | website/index.html, website/booking/index.html, website/prime-auto-care-site & booking Edge Functions | public website links/assets and read-only live booking smoke test | CI PASS; no production deployment or live booking write performed |

### Risk and dependency map
- BLOCKED — Original Android production signing keystore/secrets unavailable in CI; APK is debug-signed.
- BLOCKED — Windows Authenticode certificate not available; installer unsigned.
- BLOCKED — FCM Android config missing; closed-app push not enabled.
- BLOCKED — Production database mutation requires Owner-approved backup checksum/row counts, isolated restore rehearsal, staging migration, RLS review, rollback plan and explicit approval. No such approval was used.
- UNKNOWN / NOT TESTED — Physical Android touch/navigation, physical Windows install/upgrade, device-level booking, notifications, app-wide control inventory, second device sync, backup restore, live collection and purchase persistence.
- INFERRED — Current Unit015 purchase commit has local snapshot rollback plus strict cloud sync confirmation; a live server transaction was not observed in this run.

## Next action / units
1. Begin UNIT-016 only after confirming this checkpoint is the live PR branch head: add in-context stock item/unit creation while preserving all form values and selected line; detect duplicates; require explicit base unit and conversion; create no opening stock; add actual handler/model regression and do not claim physical PASS.
2. Keep UNIT-015 Owner cloud persistence, retry after lost acknowledgement, rollback and six-line purchase ledger reconciliation as explicit staging/Owner-UAT acceptance tasks; do not mark them PASS based on source tests.
3. UNIT-017 remains supplier payment correction, v2 purchase edit/cancel/delete and dependency-aware reconciliation; do not enable those actions early.
4. Continue one bounded unit per implementation commit, then one follow-on checkpoint-doc commit. Re-fetch PR HEAD before every write and update the branch using expected_sha and force=false.

## Safety state
Production writes: NONE. Production migrations: NONE. Website production deploy/promotion: NONE. PR merge: NONE. Owner UAT: PENDING. Do not change these states without explicit approval and evidence.


---

# HISTORICAL RECORDS (retained below; newer resume override above takes precedence)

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

---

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


---

# LIVE RESUME OVERRIDE — UNIT-014 COMPLETE / UNIT-015 NEXT — 1 JANUARY 2027

**This is the newest authoritative continuation point. It supersedes older next-unit text below.**
- Repository: `zaid404sec/zaid404sec`
- PR: [#129](https://github.com/zaid404sec/zaid404sec/pull/129), still OPEN and DRAFT; not merged.
- Branch: `work/pac-complete-implementation-20261227`
- Application source head (tested and built): `3ee2d092a3838089f1086f79f7afe13b3db2f60e`
- App version: `2.22.20`; Android package: `com.washdesk.carwash.v53`.
- Unit 014 implementation chain, in order:
  1. `1944623073677f4e96f48931907d9159d87ef973` — embedded multi-line purchase parent/line model, backward-compatible reader, app display/export adapters, v2 safety guards, model and backup regression.
  2. `042dce89cc9317ce4acd890e0314c48d5aa20031` — isolated-function regression compatibility and deterministic parent-merge tombstone tie behaviour.
  3. `f07d7bb836f26226eb20b22a16ea8c5e6d05b877` — date-wise report validation harness adapters.
  4. `3ee2d092a3838089f1086f79f7afe13b3db2f60e` — version-2 purchase predicate added to the same isolated report harness.
- Current-head CI, all PASS:
  - Installer workflow #53144807968: Android APK, Windows EXE, Google Reviews/Booking Edge Function type-check, and source/handover/release-package jobs all succeeded.
  - Website workflow #53144807942: 3D website and live public booking smoke test succeeded.
  - Local AI workflow #53144808023: local AI/CRM and disposable PostgreSQL validation succeeded.
- Candidate artifacts from that exact application source SHA:
  - APK artifact `18403981062`; APK binary SHA-256 `fd7c5eaf99e8a6be8cb06d2c5abadc3c35c8c235bfef3718578bd410e0874352`.
  - Complete Windows EXE artifact `18403708456`; EXE binary SHA-256 `6f63e7ed01d0b2a7fddb743c6419bf3f1e56abc2714de30220f94cf864b0f65a`.
  - The EXE split parts were reassembled locally and passed byte-for-byte comparison against the complete EXE.
  - Full release package artifact `18404380729`; Local AI setup `18403767880`; source archive `18403713225`; full handover `18403618635`.
- Unit 014 status: model/source changes and exact-head CI/build validation complete. Model is embedded as `purchase.lines[]` within one purchase parent; legacy flat purchases remain read-only compatible and are not migrated on read. No separate purchase-line SQL table or production DDL was introduced.
- Important boundary: this unit does NOT enable multi-line purchase creation/edit/payment/cancel UI. Version-2 mutation actions remain deliberately blocked until the next units implement line-aware stock and supplier-ledger handling. No production data/schema/migration, deployment, promotion, merge, or owner account change was performed.
- Binary signing boundary: APK is the debug build and is not production-key compatibility verified. EXE has no Authenticode signature. Neither is a production release. Do not uninstall an existing Owner APK or overwrite live data during testing.
- Global acceptance boundary: physical Android/Windows install, tap/interaction parity, live booking-to-device synchronization, background/locked notification delivery, complete control inventory, financial reconciliation and Owner UAT remain NOT TESTED / PENDING. The tracked 697 controls remain NOT physically accepted; CI/source tests do not mark them PASS.
- Exact pre-UNIT-014 rollback base: `0bb82f94b362cac3149f5521d1d9ea1afab64ef8`. Keep all commits; never reset or force-push. To roll back the UNIT-014 source chain, create one forward revert commit in reverse order: `git revert --no-edit 3ee2d092a3838089f1086f79f7afe13b3db2f60e f07d7bb836f26226eb20b22a16ea8c5e6d05b877 042dce89cc9317ce4acd890e0314c48d5aa20031 1944623073677f4e96f48931907d9159d87ef973`. Preserve this checkpoint document and the prior rollback base.
- Resume: re-fetch PR #129 and its current head; if no later change exists, continue at UNIT-015 (multi-line purchase creation UI and atomic line-wise stock posting). Read this override and `AI_HANDOVER/PR129_UNIT_014_FINISH_CHECKPOINT_2027-01-01.md` first. Keep the UI disabled until the full posting regression is green. Then checkpoint each implementation batch before beginning the next one.

---

## UNIT-014 — embedded multi-line purchase model — 1 January 2027

- Start rollback point: `0bb82f94b362cac3149f5521d1d9ea1afab64ef8`.
- Model implementation: `1944623073677f4e96f48931907d9159d87ef973`.
- Harness/sync correction: `042dce89cc9317ce4acd890e0314c48d5aa20031`.
- Report test adapters: `f07d7bb836f26226eb20b22a16ea8c5e6d05b877` and `3ee2d092a3838089f1086f79f7afe13b3db2f60e`.
- [x] Embedded `purchase.lines[]` parent model, paise-safe totals, explicit conversion factors, product/name snapshots and stable movement IDs.
- [x] Legacy flat purchase read-through without rewriting historical rows.
- [x] Whole-parent merge and retry/tombstone regression; no child table or production SQL migration.
- [x] Version-2 edit/cancel/delete/payment/correction/reversal guards; line-aware UI not enabled.
- [x] List, daily PDF/Excel and monthly report adapters.
- [x] Backup regression fixture verifies nested line arrays and integer-paise totals survive portable backup.
- [x] Exact-head Installer #53144807968, Website #53144807942 and Local AI #53144808023 succeeded on `3ee2d092a3838089f1086f79f7afe13b3db2f60e`.
- [x] APK/EXE artifacts downloaded and local SHA-256 checked; EXE split reconstruction byte-for-byte passed.
- [ ] Physical Android/Windows install, real user interactions and Owner UAT — NOT TESTED.
- [ ] Global 697-control inventory — NOT TESTED; do not infer PASS from source/CI.
- [ ] Production signing — APK debug variant, EXE Authenticode unsigned.
- **Next:** UNIT-015 multi-line purchase creation UI and atomic line-wise stock posting.
- **Rollback:** keep original commits; use a forward revert chain from newest source commit back to `1944623073677f4e96f48931907d9159d87ef973`, anchored at pre-unit base `0bb82f94b362cac3149f5521d1d9ea1afab64ef8`.


---

# Work checkpoints — Prime Auto Care / WashDesk PR #129

> Resume in this same repository and branch. A green CI build is build evidence, not feature-completion or Owner-acceptance evidence. Preserve all existing business records and permissions.

## Current release candidate — 30 December 2026 (Asia/Kolkata)

- Repository: `zaid404sec/zaid404sec`
- PR: [#129](https://github.com/zaid404sec/zaid404sec/pull/129) — Open / Draft / Unmerged
- Branch: `work/pac-complete-implementation-20261227`
- Base branch: `work/prime-auto-care-2.22.3-release`
- Source HEAD verified at the start of this follow-on checkpoint: `e172a505527f69dfc842d951ede5a9e24f689caa`
- App version: `2.22.20`
- Android application ID: `com.washdesk.carwash.v53`
- Production Supabase project: `jkjudmkqaebrgllemris`

### Current-head CI evidence for `c59c06af9a2e3f5e801837e90501c5640e0fc1c4`

| Workflow | Run | Result | Evidence |
|---|---:|---|---|
| Public Website Checks | #725 | PASS | https://github.com/zaid404sec/zaid404sec/actions/runs/52763948602 |
| Local AI Package Validation | #332 | PASS | https://github.com/zaid404sec/zaid404sec/actions/runs/52763948667 |
| Android / Windows installer build | #1671 | PASS | https://github.com/zaid404sec/zaid404sec/actions/runs/52763948742 |
| PostgreSQL 17 CRM/payment/RLS + local worker database tests | #332 (and payment lifecycle scenario first introduced in #328) | PASS | https://github.com/zaid404sec/zaid404sec/actions/runs/52763611651 and https://github.com/zaid404sec/zaid404sec/actions/runs/52763948667 |

The installer run's `npm run validate` passed for both Android and Windows. Android manifest validation confirmed app ID `com.washdesk.carwash.v53`, version `2.22.20`, and the WhatsApp Business plugin registration.

## Checkpoint history

| Checkpoint | Commit | Work recorded | Test/evidence |
|---|---|---|---|
| Recovery baseline | `957f0bba3d8cc0b45abbeebec0bc4b87729fe5dd` | Recovered PR #129, refreshed CI/production read-only state, created this checkpoint register | Baseline website/local AI checks; installer test harness repair continued below |
| Invoice payment / stock precision | `c61865acc875f7fb4a77196cdcdc6f1ecc402742` | Fail-closed invoice collection, canonical RPC-only path, stock quantity rounding, purchase conversion corrections | Focused source tests; installer caught harness scope defects and was repaired |
| ₹200 allocation fixture | `a275f7691644a9c65881d31e1bf0b22ca5a18f3d` | Added synthetic ₹200 invoice for ₹50 + ₹50 + ₹100 partial/full lifecycle | Extended disposable PostgreSQL payment migration test |
| Payment UI assertions | `887d24b94d2de5fe78c7edd6d606c948449485d7` | Asserted no local-only customer payment and explicit Owner/online prerequisites | Full validator subsequently exposed test harness assertion changes |
| Test helper repair | `941b506b49e6a38f5e0bf0cb945f33b055aa5d15` | Injected decimal stock helper into purchase/financial action harness | Full installer validation iteratively repaired |
| Report/stock harness repair | `156e5f9dabc644fc1af2175ebe7f52f21ddbad00` | Included the actual rounding helper in daily report validation context | Full validation passed this report section |
| Stock ledger harness repair | `a43b284a577af2c3298ba8ba6710fcd76b31ecb9` | Extracted the shared stock helper block into ledger regression | Full validation passed |
| Supplier payment confirmation | `ad121eb233a2687835b97ad81bf5ba271135004c` | Made purchase supplier payment/legacy verification await shared Owner sync before success | Purchase correction regression and full installer validation |
| Free-first AI runtime | `a14f89eaca371cc604517384f680f56df2b81b0d` | Added separated local worker DB design, Compose migration service and offline-demo defaults | Local package CI initially found outdated test expectations |
| Setup / pairing hardening | `9bab250a5d874a40e313d7d776ea897832bad9d1` | Offline-first local setup, optional Ollama, verified Owner pairing heartbeat | PowerShell/Compose source checks |
| Workflow reconstruction | `a2b87f72327306e54cd759fc3c7e7b69808d908d` | Reconstructed a previously invalid workflow file from a known-good base; added PG17 local runtime tests | Workflow accepted; local AI suite progressed to test assertions |
| Setup endpoint check | `dd988fe65986ef85e4109f0d90dda47cd2317b06` | Enforced an empty SUPABASE_URL in offline-demo without hard-coded cloud IDs | Local AI test rerun |
| CRM URL regex | `bed1cd9f544dd8e18d2043b70487fffbac675e3e` | Corrected exact agent webhook endpoint construction | Android source compile passed subsequently |
| Compose migration assertion | `58dc5f9e0d99fd867a88b17892a987950ce13575` | Asserted Compose mounts the local worker migration rather than inlining its DB name | Installer suite continued |
| Functional inventory | `3ec9401ba9faa05355212d705844ae3457461ec5` | Added CRM endpoint input and Copy endpoint control to the source inventory; made inventory summary count-driven | Inventory count 667; both new entries remain NOT TESTED |
| Payment reversal lifecycle | `82885a8a988cf45a5061b462ef42fced53e0c216` | Extended ₹200 test: required reversal reason, reverse partial ₹50, verify restored due, recollect against the same invoice | PostgreSQL 17 payment/CRM migration suite PASS |
| CRM regression message | `341226ed2442bcd8d3751dcd068c73b0e49038af` | Aligned missing-schema assertion with truthful data-plane diagnostic | Local AI validation PASS |
| Current-source CRM assertion | `c59c06af9a2e3f5e801837e90501c5640e0fc1c4` | Asserted Compose uses the idempotent worker DB migration file | Website #725, local AI #332, installer #1671 all PASS |

## P0 implementation status

### P0-1 Bill payment

**Source/isolated-test status: materially implemented. Production activation: BLOCKED.**

- Invoice payment UI requires an online authenticated Workspace Owner, positive invoice due, linked customer, and available canonical `collectCustomerPayment` function.
- The UI sends an exact allocation to the invoice being viewed; it does not create a local-only financial receipt.
- Payment ID and idempotency key are held in the same form during network retry; double submission is blocked.
- Success/refresh occurs only after the canonical RPC returns a confirmed result and the app applies the server's canonical snapshot.
- A missing production RPC produces an explicit failure and no-receipt message.
- Isolated PostgreSQL 17 tests exercise the same ₹200 invoice with ₹50 + ₹50 + ₹100; reverse one partial receipt with a mandatory reason; verify ₹50 becomes due again on that same invoice; recollect that ₹50; verify the invoice returns to zero due and the original reversed receipt remains in history.
- The payment migration and its Owner/RLS/idempotency/FIFO/manual-allocation/reversal tests pass on disposable CI databases. CI is not production deployment.
- **Production blockers:** the live payment table and collect/reverse RPCs were absent at the last read-only production check. No production migration, payment, or business-data mutation was performed.

### P0-2 Owner action audit

**Automated static/source coverage: partial. Physical Owner/staff acceptance: INCOMPLETE.**

- Repository inventory: 667 controls. The CRM webhook URL input and Copy endpoint button are listed explicitly.
- Both newly added controls remain `NOT TESTED` for Android and Windows.
- CI checks that static `data-action` controls have dispatch paths and that navigation/Bookings regressions pass. This is not proof that all buttons work on physical devices.
- Server-side Owner checks/RLS were exercised in isolated payment/CRM test databases. No claim is made that all modules/permissions have been physically UAT-tested.
- Continue full control-by-control physical Owner and restricted-staff tests before release sign-off.

### P0-3 Purchases

**Source/automated regression: PASS in the full installer validation. Physical UAT: INCOMPLETE.**

- Decimal stock values use six-decimal rounding and stable quantity formatting (e.g. `54.14999999999978` displays as `54.15`).
- Purchase edits use explicit base-unit conversion factors; a unit-label change alone is blocked for the same inventory product; selecting a different product reconciles old/new stock with separate append-only correction movements.
- Correction and cancellation require a reason, preserve later stock movements, and block an unsafe negative stock/value result rather than blanket-blocking all edits merely because later movements exist.
- Permanent deletion is gated on no linked paid/stock/financial dependencies; otherwise use audited cancellation/correction.
- Supplier payment and legacy verification now await the shared Owner sync commit before showing success.
- Supplier payment correction preserves the original receipt as reversed and creates an auditable replacement.
- Legacy paid-to-date rows still require Owner verification where historical payment facts are not provable from available records.
- Physical Owner UAT against sample purchases and a second Owner device is still pending.

### P0-4 AI Marketing & CRM

**Local package and isolated tests: PASS. Production CRM and real PC pairing: BLOCKED.**

- Free-first architecture: canonical business/CRM data remains in Supabase; local `pac_agent_runtime` stores worker execution metadata only; n8n internals remain in the separate `n8n` database.
- Local PostgreSQL worker role is not superuser/DB creator and cannot connect to the n8n database; the worker schema has versioned jobs, attempts, events and draft-cache tables.
- PostgreSQL 17 CI validates worker grants, synthetic queue state, CRM/payment schemas, RLS and migration behavior.
- Local setup defaults to `offline-demo`, requires no Supabase URL/key, and does not require/install/download Ollama automatically. Existing n8n named volumes and encryption key are preserved by setup.
- Local encrypted backup/restore source handles both local databases, n8n config and local environment; actual Windows backup/restore rehearsal has not been run.
- CRM screen distinguishes data API health from Realtime transport and disables PC pairing when data/pairing status cannot be verified. A token issuance is not reported as a live heartbeat.
- **Production blockers:** the live lead/activity/runner tables and lead-capture/agent-webhook/local-runner-pair functions were absent in the last production read. No production migration/function deployment and no real PC pairing or message delivery occurred.

## Release build evidence for `c59c06af9a2e3f5e801837e90501c5640e0fc1c4`

- Installer workflow: #1671 — PASS.
- Website workflow: #725 — PASS.
- Local AI workflow: #332 — PASS.
- APK output: `app-debug.apk`; Android package `com.washdesk.carwash.v53`; version `2.22.20`.
- Android original release keystore was not configured in CI, so the APK is a debug candidate. Do not install over the production app until the original signing key is securely configured and a matching update signature is verified.
- Windows EXE built successfully, but no Authenticode certificate was configured; the installer/uninstaller are unsigned.
- Exact artifact SHA-256 and direct download records are in the release manifest created with this checkpoint package. These files are development candidates, not install-approved production releases.

## Production gate / Owner approval

- Owner cloud backup: NOT OBTAINED in this session; no authenticated Owner cloud session was available.
- Backup completeness: the existing cloud backup function's export allowlist omits critical workspace membership and idempotency/booking access tables. It is not accepted as a complete production recovery artifact.
- Isolated restore rehearsal: NOT PERFORMED; identity-bound restore requires a safe separate isolated project and staging evidence.
- Security/RLS review: disposable CI tests passed for the new migrations; production deployment review remains incomplete.
- Owner migration/local-runner model approval reference: NOT PROVIDED.
- No production SQL, Edge Function, live Vercel promotion, customer payment, CRM lead, message, or business-data write was performed.
- No paid cloud resource/project/branch was created. NOVA was not restored.
- Do not bypass release gates, ask for private keys in chat, install Docker/Ollama on the Owner PC, uninstall the current APK, or clear app data.

## Next actions (first incomplete items)

1. Configure the original Android signing keystore and Windows Authenticode certificate as private GitHub Actions secrets; build and verify signer identity/update compatibility. Never paste secret material in chat.
2. Complete a full Owner cloud backup including currently omitted membership/idempotency/access tables, verify its SHA-256 and counts, then rehearse restore in an authorized isolated environment.
3. Complete migration/function/RLS security review and explicit Owner approval; only then deploy production payment/CRM migrations and functions.
4. Verify actual lead capture → canonical Supabase lead/activity → owner app read → local paired runner heartbeat → Owner-approved draft on a controlled synthetic/test lead.
5. Run physical Owner and restricted-staff UAT for the 667-control inventory, purchases, invoice partial/reversal/recollection and second-device sync.
6. Only after all above, remove Draft status/prepare release; retain the source, handover and hash manifests for the release commit.

## Resume rule

Before each continuation, fetch PR #129 and its branch HEAD, read this file, read Sections 20–22 of the controlling handover, and start from the first incomplete action above. Never force-push, reset destructively, switch to another branch, or create a replacement application/repository.

## Follow-on purchase preview correction — 30 December 2026

- Preceding verified baseline was `c59c06af9a2e3f5e801837e90501c5640e0fc1c4`, with website #725, local AI #332 and installer #1671 green.
- Checkpoint/release documentation was pushed in `5a1bc1c8b075f46ac97afd7eb19e35da08f11952`; installer #1672 was triggered for that SHA.
- Final source review identified that changing a purchase's selected inventory product could make the preview display `new base quantity - old base quantity` as a single net amount, even though the actual save correctly posts separate old-product removal and new-product addition movements.
- Correction commits: `5eb7ea7fc2379e032c28a1b02d41cf82db7b7ea9` and `ff3eb17ad34e4f513ff7614be4d406d63d066a2f`.
- The new pure `purchaseStockImpactPreview()` helper now states separate old-product removal and replacement-product addition in the preview; same-product edits continue to show the single base-unit delta and unit-label-only warning. The focused purchase test includes the Litre → Packet preview, same-product reduction and new purchase addition examples.
- Validation status for this follow-on correction: **PENDING** a fresh current-HEAD installer and local-AI run. Earlier #1671 was built before this purchase-preview change and must not be used as its test evidence.
- No Owner business data, production schema, payment, migration or deployment was changed.

## Invoice Add Payment exception recovery — 30 December 2026

- Recovered the exact PR #129 source artifact for e172a505527f69dfc842d951ede5a9e24f689caa; confirmed the current invoice-level Add payment handler calls the canonical Owner-only WashDeskCloud.collectCustomerPayment() RPC and allocates the receipt only to the invoice being viewed.
- Source inspection confirmed that an unconfirmed result resets the form submit lock and preserves the same payment ID/idempotency key for a safe retry. The shared cloud service also translates missing-RPC/schema-cache errors into a clear no-receipt message.
- Found one additional failure-path gap: if the payment service unexpectedly rejects its Promise instead of returning its documented {ok:false} result, the invoice form's async submit handler could exit before resetting its submit lock. Added a defensive catch that converts the rejection into an explicit failed result; the existing retry branch then re-enables the button and retains the same idempotency identifiers. No local receipt or success message is created.
- Focused test updated: node scripts/pac-customer-payment-regression.mjs — PASS locally against the exact e172 source plus this patch. It now asserts the rejection recovery branch as well as the Owner/RPC/allocation/idempotency rules.
- Commit 1 (handler): 53b0dbd35916e0629418c3f6cbacd63d98e282cc.
- Commit 2 (regression assertion): 58398ef577d78245ad556f586d3dcd54cf54b199.
- Local full npm run validate was attempted but could not complete in this sandbox: the source archive does not include installed npm dependencies, and offline npm ci cannot retrieve the uncached esbuild package. Earlier dependency-free scripts passed up to validate-app.mjs; a later standalone UIUX test also needs the generated additional-work.bundle.js asset. This is an environment limitation, not a passing full validation result.
- Fresh GitHub Actions validation for 58398ef577d78245ad556f586d3dcd54cf54b199 is not yet confirmed. Do not reuse run #1675 as evidence for these two new commits.
- Production activation remains BLOCKED: the payment RPC/migration is not to be deployed until the verified Owner backup, isolated restore rehearsal, security review and explicit Owner approval are complete. No live payment or production database write was attempted. No physical Android/Windows payment test was performed.

- Live production schema recheck (read-only, 30 December 2026): public.washdesk_customer_payment_transactions is absent from the current public table inventory; pg_proc returns no public.washdesk_collect_customer_payment or public.washdesk_reverse_customer_payment signatures. This confirms the invoice-level payment RPC is still unavailable in production. No DDL or business-data write was executed.
- Historical follow-on resume point above is superseded by the current 30 December 2026 customer collection / New Bill / invoice balance checkpoint appended below. Use source-tested SHA 6e1e2aa6306264ca550c257df22816d3995c8acc for this slice; next steps are the production backup/restore/approval gate and physical Owner UAT. Do not claim payment is live before production RPC installation and controlled end-to-end acceptance.

## Customer collection / New Bill / invoice balance slice — 30 December 2026

- Owner requirement pack inspected: PRIME_AUTO_CARE_OWNER_IMPLEMENTATION_PACK.zip. Its screenshot shows production customer collection rejected because the production payment RPC is not installed; no receipt was recorded.
- Source-tested app commit: 6e1e2aa6306264ca550c257df22816d3995c8acc (v2.22.20 / Android package com.washdesk.carwash.v53).
- Customer search by name/mobile/vehicle now displays aggregate total collections and current outstanding; customer list (mobile/desktop), profile and payment history show aggregate collections as a distinct value.
- Total collections are derived from non-voided invoice payment/allocation rows once, not transaction headers plus allocation rows. This prevents duplicate counting for one customer payment split across multiple invoices. Reversed/voided receipts are excluded. Historical receipts from cancelled invoices remain in collections history, but cancelled invoices are not included in current outstanding.
- Customer collection modal has an invoice-wise FIFO/manual preview: prior due, applied amount, and remaining due for each bill. FIFO order is invoice date, createdAt, then stable invoice ID. The regression proves ₹250 against an oldest ₹500 bill leaves ₹250 on that same bill and allocates nothing to a newer invoice while old due remains. The server-side RPC still must recalculate and validate actual allocations.
- New Bill preview displays previous outstanding, today's invoice total, amount received against this new invoice, current invoice due, and projected total customer outstanding. Old debt is not added to the new invoice grand total; payment entered in New Bill applies only to the new invoice. Existing debt is collected through Customer Profile → Collect Outstanding Payment.
- Saving a new invoice stores previous outstanding, its own invoice balance after its own initial payment, and the projected combined outstanding as an issue-time snapshot. Invoice HTML, recovery/fallback invoice, PDF and TXT show the same issue-time values with an explicit note that prior invoices remain separate.
- Regression file updated: car-wash-erp/scripts/pac-customer-payment-regression.mjs. It executes the app FIFO preview helper for the ₹500/₹250 case and the saved-invoice snapshot helper for ₹500 + ₹250 = ₹750; walk-in invoices produce no false customer snapshot.
- Build/test evidence on exact source SHA: installer #1684 PASS (Android APK, Windows installer, Edge Function type-check, source/handover/full-release packaging); website #738 PASS; Local AI/PostgreSQL #350 PASS including CRM Owner/RLS, separate customer payment DB FIFO/idempotency/reversal/Owner RLS, and worker DB privilege isolation.
- Tested APK: 57,861,567 bytes, SHA-256 300c4cbe0f09017216101e6140f16def52a2ca47313e3ba073a1834f44b7ef83. Tested EXE: 107,749,647 bytes, SHA-256 f65a700200743462321a42855cf7ca86d636a745157daaf2f0747e41cb510f03. EXE split/reassembly matched byte-for-byte. Android build is debug variant; Windows EXE unsigned. See AI_HANDOVER/PR129_CUSTOMER_COLLECTION_BALANCE_CHECKPOINT_2026-12-30.md for artifact ZIP digests and all gates.
- Read-only production Supabase check on 30 December 2026: public.washdesk_customer_payment_transactions is absent and public.washdesk_collect_customer_payment / public.washdesk_reverse_customer_payment have no public function signatures. Also absent are marketing_leads, agent_activity_logs, pac_local_runner_pairs and lead-capture / agent-webhook / local-runner-pair functions.
- Production payment collection remains OFF. No production DDL, migration, RPC/function deployment, payment, CRM lead, message, deployment promotion or business-data write occurred. The migration's complete Owner backup + hash/counts, isolated restore, RLS/security review and explicit Owner approval gates are unchanged.
- Physical Android/Windows acceptance and Owner/staff UAT remain pending. The 667-control inventory is not physically verified by this source/CI slice. Do not mark Owner acceptance complete.
- Exact next action: securely obtain original Android release keystore + Windows Authenticode certificate; complete the verified Owner backup/restore/security/approval gates; only then migrate production payment objects and run controlled synthetic ₹500→₹250 FIFO, settle, reversal, retry and Android/Windows canonical refresh acceptance. Keep PR #129 Draft/unmerged until sign-off.


## UNIT-012 — 1 January 2027 — Owner directive integration
- Documentation-only unit committed as `6274d5dbfd5456c6d56aa614086c6c48e29eb99e` on the existing PR #129 branch.
- Master implementation directive added under `AI_HANDOVER/`; accounting invariants, purchase/collection workflows and customer-vehicle management specifications added under `docs/accounting/`.
- Confirmed source gaps at app SHA `6e1e2aa6306264ca550c257df22816d3995c8acc`: customer vehicle Edit/Remove missing; purchase form remains single item per record, not one multi-item voucher.
- Parent CI #1687/#741/#353 succeeded; CI is not physical Android/Windows acceptance.
- Control inventory remains 667 NOT TESTED; zero physically accepted.
- App regression NOT RUN because application source was unchanged. Production data/schema/migrations/deployments were not touched.
- Next: UNIT-013 — implement Owner-authorized Customer Vehicle Edit/Remove/Restore and test.

## UNIT-013 start — 1 January 2027

- Start checkpoint: `b6e06c1b13be0a075b7db86b245b5cb6f919d694`; latest PR head at unit start was `64e621fb1b6b68e11866f421b635f95abde0dc16`.
- Source baseline: `6e1e2aa6306264ca550c257df22816d3995c8acc`; application source has not yet changed in UNIT-013.
- Recovered data model: vehicles are records inside canonical `washdesk_sync.payload.vehicles`; `washdesk_merge_sync` checks authenticated Owner membership; duplicate plate function currently counts archived and active vehicles together.
- New vehicle lifecycle must remain archive-only (not hard delete), stable ID/history preserved, archive excluded from all active pickers and loyalty, online Owner-only merge with retry-safe stable operation ID.
- No production write or migration. Next action: code gated migration + isolated PG test, then client UI and source regressions.

## UNIT-013 complete — Customer Vehicle Edit / Archive / Restore (1 January 2027)

- Tested application source SHA: `2d26d636360b276368abb17901453a00fc7866cd`; exact source CI installer #1712, website #766, Local AI/PostgreSQL #391 all PASS.
- Start checkpoint: `b6e06c1b13be0a075b7db86b245b5cb6f919d694`. Finish checkpoint file: `AI_HANDOVER/PR129_UNIT_013_FINISH_CHECKPOINT_2027-01-01.md`; its documentation commit is `3f4601dd014b1fd221e49365fe2d2ca4d28365fd`.
- Customer Profile active vehicle cards have Edit and Remove/archive. Archived Vehicle History shows Restore. Add, Edit, Archive and Restore now require online Workspace Owner access and canonical `WashDeskCloud.syncNow()` acknowledgement; stable operation IDs and lifecycle audit events are retained. No local-only success is shown.
- Archive is soft; stable vehicle ID and all historic invoice/payment/booking links remain. Archived vehicles are excluded from active selectors/booking matching/loyalty; duplicate active registration remains blocked; restore checks for an active conflict. New invoices use stable vehicleId for loyalty; legacy no-ID invoices retain plate fallback.
- Additive migration `20270101000100_pac_vehicle_archive_uniqueness.sql` is hard-gated on verified backup/staging hash, successful restore flag and Owner approval reference. It is NOT deployed. Disposable PostgreSQL #391 proved fail-closed without gate evidence and active/archive/restore/phone uniqueness behavior with synthetic isolated evidence.
- Files: `car-wash-erp/index.html`, `car-wash-erp/package.json`, `car-wash-erp/scripts/pac-customer-vehicle-regression.mjs`, `car-wash-erp/scripts/pac-release-regression.mjs`, `car-wash-erp/scripts/pac-vehicle-archive-migration-test.sql`, new migration, `.github/workflows/ai-marketing-automation-validation.yml`, inventory updated to 697 controls. New control statuses remain NOT TESTED.
- Release #1712 produced APK SHA `6f0fc48528372388f96a253adb27f5f8492dc81510ea6bdd2c56dd719e7bef8f` (57,866,819 bytes, debug variant) and EXE SHA `e55e88caa2e7cbfe1480dd965988cb43cece9ad4cf3a683e9bc23dfca3907b35` (107,751,259 bytes, unsigned). EXE parts reassemble byte-for-byte. Complete hashes and other package links/digests are in the finish checkpoint.
- Physical Android/Windows device UAT and all 697 controls remain NOT TESTED; 0 physically accepted. Production schema validator was read-only checked and remains the original all-vehicle function; no production DDL/write/migration occurred.
- UNIT-013 is complete at source/test/build level only. Next: UNIT-014 — backwards-compatible multi-line purchase data model. Inspect all consumers and backup/restore first; preserve legacy one-line purchases. Start with schema/model and disposable migration/merge tests, then UNIT-015 UI.

---

## UNIT-017 — 1 January 2027 — supplier payment and purchase lifecycle

- Source commit: `d77dc4ebf5094f710c5eaef40f13104bbabf3b48`; full `npm run validate` PASS in Actions #53167542709.
- Implemented separate supplier receipts/idempotency/reversal, multi-line purchase edit stock compensation, cancel/delete dependency guards, audit/tombstone, stockTracked=false exclusion and dated payment-method cashflow.
- 20 new control rows; inventory total 751. Android 751 NOT TESTED; Windows 746 NOT TESTED + 5 Android-only N/A; 0 accepted.
- No production mutation/deployment/merge. Next UNIT-018: verify later invoice payment with disposable database and accounting reconciliation.

---

## UNIT-018 START — 1 January 2027 — saved invoice later-payment regression
- Start / rollback anchor: `09da91ceb7825fe750c5cf05bf5e585b95f3e263`; PR #129 remains Open / Draft / Unmerged.
- UNIT-017 is source/validation complete at source commit `d77dc4ebf5094f710c5eaef40f13104bbabf3b48`.
- Preserve the existing saved-invoice payment UI and `washdesk_collect_customer_payment` / `washdesk_reverse_customer_payment` service.
- Add exact disposable Postgres acceptance: ₹1,000 invoice; ₹400 + ₹300; reverse ₹300; net paid ₹400; due ₹600; retry same IDs no duplicates; customer/invoice/cash-bank reporting checks.
- Existing Android 751 / Windows 746 controls all remain NOT TESTED (five Windows N/A), zero physical acceptance. No production migration or write.

---

## UNIT-018 FINISH — 1 January 2027 — saved-invoice later payment

- Source/test commit: `e63f6c7a2997de868992fa80628feafd565f4c03`; rollback/start: `0817c0df2f699f4fef56efb9b4080f4b8aff2c87`.
- Added isolated PostgreSQL acceptance for ₹1,000 saved invoice, ₹400+₹300 partials, reverse ₹300, verify ₹400 net / ₹600 due, idempotent retry, immutable history, cash ₹400/UPI ₹0; second invoice ₹400+₹600 = fully paid with ₹400 cash/₹600 bank.
- Local AI/PostgreSQL push #53168661640 + PR #53168666625 PASS. Public website/read-only booking #53168666615 PASS. Installer #53168666602 still running at doc checkpoint.
- Full source validation step passed; production/physical UAT not performed. 751 Android / 746 Windows NOT TESTED; 5 Windows N/A; zero accepted.
- Next UNIT-019: exact ₹2,650 combined outstanding / ₹2,000 receipt / ₹650 remaining deterministic FIFO/manual allocation.
---

## UNIT-019 START — 1 January 2027
- Start / rollback anchor: `d4f7705a127884a7c68c0b21bd50e18698b2ce03`; PR #129 remains open/draft/unmerged.
- Verify ₹2,650 combined outstanding across three invoices ₹1,000 / ₹1,000 / ₹650.
- One ₹2,000 FIFO receipt allocates ₹1,000 + ₹1,000, leaving ₹650; retry must not create duplicate header or child rows.
- Repeat as manual ₹1,000 / ₹650 / ₹350; resulting due ₹0 / ₹350 / ₹300 = ₹650. Reconcile Cash and Bank Transfer totals.
- Disposable PostgreSQL only; preserve Owner-only RPC and no production writes.
- Physical acceptance remains 751 Android / 746 Windows NOT TESTED + five Windows N/A; zero accepted.

---

## UNIT-019 finish / UNIT-020 start — 1 January 2027

UNIT-019 automated acceptance PASS on PR source #8805958; push Postgres #53169710910 and PR Postgres #53169715214 PASS; public read-only website #53169715210 PASS; installer #53169715227 SUCCESS. APK and EXE checksums/manifest recorded in UNIT-019 finish checkpoint. UNIT-020 start anchor: 8805958232920cbce1d4b9d0c948b873016d1435. Implement New Bill + Create Service with Owner price approval, preserve bill draft fields, stable ID, applicability/duplicate/rollback/snapshot tests.


---

## STEP 0 — 2 JANUARY 2027 — LIVE RECONCILIATION

PR #129 live head before checkpoint: `a7f08fc0ee1ecc2cf318afbef822b8cc3e309fa9`; no source changes in Step 0. Units 020, 021 and 022A are documented in the new finish checkpoints. Installer #53190456470, website #53190456492 and Local AI/PostgreSQL #53190456473 passed on `5bc4701…`; exact branch-head Local AI run #53246449216 passed on `a7f08fc0ee1ecc2cf318afbef822b8cc3e309fa9`. Inventory: 769 unique rows, Android 769 NOT TESTED, Windows 764 NOT TESTED + 5 Android-only N/A, zero physically accepted. GSC public token URL is unverified; Vercel preview failed `git_info_fail`; existing production deployment remains at `d3de566…`. Next: UNIT-022B.

---

# UNIT-020 FINISH CHECKPOINT — IN-CONTEXT NEW BILL SERVICE CREATION
**Date:** 2 January 2027 · **PR:** #129 · **Branch:** `work/pac-complete-implementation-20261227`
**Implementation commit:** `1fc14c1266de523e7f73d021c1f38ef860ee4d5f`
**Reconciled tested source:** `5bc4701579209da8ace9d589682861ee8d6e00fa`
**Live pre-checkpoint head:** `a7f08fc0ee1ecc2cf318afbef822b8cc3e309fa9` · **App:** 2.22.20 · `com.washdesk.carwash.v53`

## Implemented
- Added a service model bundle and an in-context Create Service action in New Bill.
- The service flow snapshots/restores the active bill draft, customer/vehicle, current lines and related values on cancellation/failure.
- Saving requires an authenticated online Workspace Owner session and confirmed canonical cloud sync; no local-only success is shown.
- Added duplicate-name, applicability, active/inactive, price confirmation and quote safeguards.
- New services receive stable IDs; issued invoice line snapshots preserve historic descriptions/prices.
- Added focused source regression and included it in `npm run validate`.

## Verification and limits
- Installer [#53190456470](https://github.com/zaid404sec/zaid404sec/actions/runs/53190456470) SUCCESS on `5bc4701…`, including app validation, Android APK build, Windows x64 installer, Edge Function type-check and source/handover/full-release packaging.
- Public website [#53190456492](https://github.com/zaid404sec/zaid404sec/actions/runs/53190456492) SUCCESS; Local AI/PostgreSQL [#53190456473](https://github.com/zaid404sec/zaid404sec/actions/runs/53190456473) SUCCESS.
- These later runs include UNIT-020 and subsequent fixes through UNIT-022A. Source/CI PASS only; physical Android/Windows interaction, live cloud catalogue transaction and Owner UAT NOT TESTED. Production catalogue migration is not applied.


---

# UNIT-021 FINISH CHECKPOINT — STAFF ATTENDANCE WHATSAPP DRAFTS
**Date:** 2 January 2027 · **PR:** #129 · **Branch:** `work/pac-complete-implementation-20261227`
**Implementation commit:** `8767a7c7196718e26033e989b2d1e26a9131f759`
**Follow-up source/test commits:** `a06b0360aaf3bc462992972f34f8072eb61b6132`, `6d6a825711063b729e44b669604049b361cbfc80`, `dd0b1a817a00a349b559e0130a3885c4c2348f1c`, `3cbdc478a1ccc1284577509680b4471195087071`, `9853da5d624a0a33eed3a9973a21f2116271f140`, `34efe0a5f9c8741292d2769d21112018df6c5444`, `4771c51da2ed651dbdf9476ebba2b1bad6def4d1`, `d83d174ddb3b57f6b00780cac08500ddc4fdd5c8`
**Reconciled tested source:** `5bc4701579209da8ace9d589682861ee8d6e00fa`

## Implemented
- Owner-only queue prepares individual staff attendance WhatsApp drafts for check-in, lunch start/end and check-out.
- States: DRAFT, OPENED_IN_WHATSAPP, OWNER_CONFIRMED_SENT, SKIPPED and FAILED. Opening WhatsApp is not proof of sending.
- Owner manually reviews and presses Send in WhatsApp, then returns to record confirmation. No automatic message sending was added.
- Added the message model, regression coverage, backup inclusion and conflict-safe sync integration.
- An additive merge migration exists but is NOT applied to production.

## Verification and limits
- Installer [#53190456470](https://github.com/zaid404sec/zaid404sec/actions/runs/53190456470) SUCCESS on `5bc4701…`; its Android validation includes the package's `npm run validate` chain and attendance message regression.
- Local AI/PostgreSQL [#53190456473](https://github.com/zaid404sec/zaid404sec/actions/runs/53190456473) SUCCESS; Public website [#53190456492](https://github.com/zaid404sec/zaid404sec/actions/runs/53190456492) SUCCESS.
- Initial installer attempts failed on test assertion/fixture ordering; follow-up commits corrected these, and the later installer completed successfully.
- Source/CI PASS; real send/delivery, physical Android/Windows use, second-device sync and Owner UAT NOT TESTED. No staff message was sent by automation and no production migration was applied.


---

# UNIT-022A FINISH CHECKPOINT — STAFF ADVANCE ISSUE METADATA
**Date:** 2 January 2027 · **PR:** #129 · **Branch:** `work/pac-complete-implementation-20261227`
**Implementation commit:** `5bc4701579209da8ace9d589682861ee8d6e00fa`
**Live pre-checkpoint head:** `a7f08fc0ee1ecc2cf318afbef822b8cc3e309fa9` · **App:** 2.22.20 · `com.washdesk.carwash.v53`

## Implemented
- Staff Advance issue date/time capture; occurrence timestamp stored with IST offset.
- Validates real calendar date, no future issue date, 24-hour time and exact two-decimal money input.
- Added payment method, optional reference/UTR and case-insensitive duplicate-reference protection.
- Locks original staff/date/time/mode/reference where an advance has recovery/salary-adjustment history.
- Linked cash-ledger record receives issue time and reference.
- Added `pac-staff-advance-issue-metadata-regression.mjs` to `npm run validate`.

## Verification and limits
- Installer [#53190456470](https://github.com/zaid404sec/zaid404sec/actions/runs/53190456470) SUCCESS; Android source validation and APK build, Windows x64 installer, Edge Function type-check, source/handover/full-release package jobs all passed.
- Public website [#53190456492](https://github.com/zaid404sec/zaid404sec/actions/runs/53190456492) and Local AI/PostgreSQL [#53190456473](https://github.com/zaid404sec/zaid404sec/actions/runs/53190456473) SUCCESS.
- UNIT-022A is issue metadata only. Dedicated reversal/correction, closing register and full monthly reconciliation remain **UNIT-022B — NOT COMPLETE**. No Staff Advance-specific reversal handler was found in the inspected current source.
- Physical device acceptance and real transactions NOT TESTED. No production change occurred.


---

# UNIT-022B START — STAFF ADVANCE LIFECYCLE / REVERSALS / REGISTER RECONCILIATION
**Start date:** 2 January 2027 (Asia/Kolkata)  
**PR:** #129 · **Branch:** `work/pac-complete-implementation-20261227`  
**Start / rollback anchor:** `79ecb31a3e161e2443a3700a3c369c1e44d90bce`  
**App version:** 2.22.20 · **Package:** `com.washdesk.carwash.v53`  
**Parent reconciliation:** `79ecb31a3e161e2443a3700a3c369c1e44d90bce` (Step 0 docs checkpoint)

## Baseline findings (source review at the start SHA)
1. Staff Advance issue records contain `date`, `time`, `occurredAt`, amount, mode, reference and a linked `db.expenses` cash-ledger row.
2. Cash recovery entries are stored in `advance.adjustments[]` with `type:'cash-recovery'` and an ID. Salary offsets are stored in the same array without a typed event/ID in older code.
3. Current `staffAdvanceRecoveredAmount` / `staffAdvanceOpenAmount` count gross recorded adjustments. No Staff Advance-specific reversal handler exists, so reversing a recovery would require unsafe editing/deletion.
4. `deleteStaffAdvance` can remove an issued advance and its linked expense when no recovery has yet been recorded. This is not a safe permanent-history model for a posted cash outflow.
5. `staffSalaryPaid` and the selected-month register read salary offsets from adjustments, while daily/monthly outputs separately project issue rows, cash receipts and salary offsets. There is no reversal event category to reconcile across these consumers.
6. Monthly report and Excel rows need to distinguish an original receipt/offset from a later reversal. A later reversal must not rewrite a previous period's historical state.

## Scope of this unit
- Introduce stable adjustment identities and typed salary-offset entries for new postings while keeping legacy rows readable.
- Append reversal events linked to the exact original adjustment; validate date, reason, amount, cumulative reversal ceiling and duplicate retry/reference.
- Calculate open balance from net valid adjustments as of the requested date/month, keeping legacy unlinked amounts separate.
- Reconcile payroll settled/advance deduction, register, daily/monthly summary, PDF and Excel rows. Cash refund reversals are cash outflows; salary-offset reversals restore the advance balance but are not falsely counted as cash receipts.
- Disable unsafe deletion of posted advance/linked cash-ledger history. Do not destroy source receipt/offset events.
- Add isolated regression fixtures for issue → recovery → partial/full reversal, salary-offset reversal, duplicate/over-reversal, date boundaries, month boundaries and failed-save rollback.

## Files in scope
- `car-wash-erp/index.html`: Staff Advance helpers/forms, salary adjustment writer, recovery-history/register and daily/monthly reporting.
- `car-wash-erp/scripts/pac-staff-advance-recovery-regression.mjs`: focused existing regression suite.
- `car-wash-erp/package.json`: only if the focused test needs a separate validation entry.
- `docs/accounting/ACCOUNTING_INVARIANTS.md`, audit inventory and per-unit checkpoint: only where this unit establishes a new user-visible control or invariant.

## Must not change
- No production customer/staff/payroll records, no production migration or database reset.
- No unrelated booking, purchase, website, CRM or platform packaging logic.
- No rewriting of existing cash-recovery or salary-offset entries; retain legacy rows and the current issued advance identity.
- No production release, deploy, PR merge, signing or Owner UAT claim.

## Test / acceptance plan
- Pure fixture: ₹500 issue → ₹200 cash recovery → ₹50 reversal leaves ₹350; reverse the remaining ₹150 to restore the advance outstanding to ₹500.
- Salary fixture: issue ₹500 → ₹200 payroll offset; reverse ₹75 of that offset and verify net payroll offset ₹125 and advance outstanding ₹375, with old-period as-of results unchanged before the reversal date.
- Reject zero/negative, >2-decimal, future/pre-source dates, over-reversal, duplicate operation/reference and missing reason.
- Verify separate staff and month/date cutoffs; original event plus reversal remain in the append-only array.
- Verify cash refund reversal affects cash/online outflow once; salary offset reversal is non-cash and changes payroll/advance balance once.
- Verify failed save restores the entire workspace snapshot; do not claim production or physical tests.

**Status:** STARTED — no UNIT-022B application source changes at this checkpoint.  
**Next:** implement and validate net adjustment/reversal helpers first; then UI and report integration in separately tested commits.


---

# UNIT-022B-01 FINISH CHECKPOINT — STAFF ADVANCE NET ADJUSTMENT CORE
**Date:** 2 January 2027 (Asia/Kolkata)  
**Repository:** `zaid404sec/zaid404sec` · **PR:** #129 (OPEN / DRAFT / UNMERGED)  
**Branch:** `work/pac-complete-implementation-20261227`  
**Implementation start anchor:** `bfe3943427906034858bfca92838971578442516`  
**Implementation commits:** `e56c347bb0088756ca1a293a0eadf31fcbcdd196`, `f5c88e94cdb4c1da618261d658d5786d87896a31`, `d50e439426dcd9dcdda3fda9368fee374658800b`, `5b6dc9072e34d97353985a558253c87d3b3bbc77`  
**Exact tested head:** `5b6dc9072e34d97353985a558253c87d3b3bbc77`  
**App:** 2.22.20 · Android ID `com.washdesk.carwash.v53`

## Scope completed in this sub-unit
- Added explicit reversal event types for cash recovery and salary offset, with stable links back to their source adjustment.
- Introduced a deterministic key for existing legacy adjustment rows without IDs. The original legacy row is not rewritten to add a key.
- Added reversal input validation for source identity/type, exact two-decimal amount, a valid date no earlier than the source and no later than today, a meaningful reason, cumulative reversal ceiling and duplicate reversal reference.
- Changed the balance breakdown to calculate net cash recovery and net salary adjustment as of a chosen date. A later reversal does not change an earlier historical balance.
- New payroll advance offsets now receive a stable ID and the explicit `salary-offset` type; payroll settlement uses net salary offsets.
- Corrected salary allocation to use advance balances as of the selected payroll period end. It no longer consumes a recovery/reversal that occurred after the selected month.
- Staff Advance open/recovered calculations now use net adjustment history rather than gross amounts.

## Exact files changed
- `car-wash-erp/index.html`
- `car-wash-erp/scripts/pac-staff-advance-recovery-regression.mjs`
- `car-wash-erp/scripts/validate-app.mjs`

## Automated verification at the exact tested head
- Installer workflow [#53253088611](https://github.com/zaid404sec/zaid404sec/actions/runs/53253088611): **SUCCESS**.
  - Android `npm run validate` source validation: PASS.
  - Android APK build and package verification: PASS; application ID `com.washdesk.carwash.v53`, version `2.22.20`.
  - Windows x64 installer build and package: PASS.
  - Google Reviews / Booking Edge Function type-check and read-only live booking configuration smoke test: PASS.
  - Source, handover and full release package assembly: PASS.
- Public website checks [#53253088616](https://github.com/zaid404sec/zaid404sec/actions/runs/53253088616): **SUCCESS**.
- Local AI/PostgreSQL validation [#53253088609](https://github.com/zaid404sec/zaid404sec/actions/runs/53253088609): **SUCCESS**.
- Push Local AI validation [#53253084909](https://github.com/zaid404sec/zaid404sec/actions/runs/53253084909): **SUCCESS**.
- Two earlier exact-head installer attempts failed because existing test harnesses did not include newly required helper dependencies. The harnesses were corrected in the follow-up commits above; the final exact-head installer run completed successfully.

## Binary artifact evidence — development candidates only
Run: [#53253088611](https://github.com/zaid404sec/zaid404sec/actions/runs/53253088611)
- Android artifact `WashDesk-Android-APK` (artifact ID `18447154887`), artifact ZIP SHA-256: `76907353b94a628e8c321c19496bbd6d9734cfafaf48b955a3b6dc5d4e43df58`. Extracted APK size: 57,893,455 bytes; SHA-256: `84b014238529bb3def5e1da4438163d794f15cb6d4e910fd3c54cd9c4d905089`. It is a debug-signed APK, not a production update signed with the Owner's existing key.
- Windows installer file: `Prime-Auto-Care-Setup-2.22.20-x64.exe`, 107,763,015 bytes; reconstructed from the two workflow split parts and PE header verified; SHA-256: `694c00549f877b61bd6e30278ed204bd448d8d54d9b706ab9ba80b9b7e50e8c9`.
- Windows installer source log explicitly says no code-signing certificate was configured and signing was skipped. PE security directory is empty; Windows installer is **unsigned**.
- Windows part 1 artifact ID `18448125682`, SHA-256 `5540e8f5ed6d14875ba52a9ca5f953a2eef03528da648387786c19defe2fc3c5`; part 2 artifact ID `18448011107`, SHA-256 `8ad685247babd19dabd5dcaba558b953d8fc329849e0bd21fa3b4c7396cdd807`.
- Combined Windows installer artifact ID `18448280016`, SHA-256 `7177fc7f911e5a463b84c916671ab8e45bb9e2a3033cb0b1e6e05e734fb5b258`.
- Project source artifact ID `18447961234`, SHA-256 `1360c51d5dc197f387e0ab53bdbca3aa55401f9e4d54db710312843a0bd42e63`.
- Full release package artifact ID `18446614572`, SHA-256 `6c188822a46bead58fcb6b3698c65497f1425a253e62db1c0589a3f1656803c3`. Full package is larger than the Files materialization limit and its ZIP container was not independently extracted here; GitHub Actions package assembly job passed.

## Not tested / not done
- This checkpoint does **not** implement the reversal entry UI or append new reversal rows through an Owner action.
- Cash refund expense posting and cash/bank reconciliation for an actual returned payment remain to be implemented.
- Staff Advance history view still needs to display cash and salary adjustments alongside reversal events.
- Posted advance deletion is not yet disabled/converted to an auditable cancel/reverse action.
- Daily/monthly reports, PDF and Excel consumers still need explicit reversal/refund lines and net totals.
- Production DB, second-device sync, cloud posting, physical Android/Windows use and Owner UAT are NOT TESTED. No production write/migration or deployment occurred.
- Parent UNIT-022B remains **IN PROGRESS**. Only sub-unit 022B-01 is source/CI complete.

**Next exact sub-unit:** UNIT-022B-02 — Owner reversal form/history and safe posted-advance lifecycle, with idempotent save/rollback tests.


---

## UNIT-022B-02 — FINISH CHECKPOINT — 2 JANUARY 2027

- Source implementation/test commits: 1f4a8ace0dff3cd62c4e2f379f19979c8c446d73, c2bffe0fb9589b3bb0b536d311de1a92191b54dc, a32c9d33e23e1484449dd87747073a52d0bdd2fa and 4afe731e182175add4800586f5eaf6be92aa58cd.
- Added reversal UI/history, append-only source-linked reversal entries, optional real cash refund rows, duplicate/refund reference guards, save rollback and permanent issue edit/delete guards.
- Updated active control inventory to 780 unique controls; Android 780 NOT TESTED; Windows 775 NOT TESTED + 5 Android-only N/A. Retired Edit/Delete IDs are separately retained.
- Installer #53255045040, website #53255045060 and Local AI/PostgreSQL #53255045058 passed on exact tested head 4afe731e182175add4800586f5eaf6be92aa58cd.
- Development artifact evidence and signing limits are recorded in PR129_UNIT_022B_02_FINISH_CHECKPOINT_2027-01-02.md.
- Pending: daily/monthly cash flow and payroll/register/PDF/Excel reconciliation, actual cloud/second-device persistence, physical Android/Windows testing and Owner UAT.
- Next: UNIT-022B-03.


---

# UNIT-022B-03 START — STAFF ADVANCE DAILY / MONTHLY / PDF / EXCEL RECONCILIATION

**Start date:** 2 January 2027 (Asia/Kolkata)  
**Repository:** `zaid404sec/zaid404sec` · **PR:** #129  
**Branch:** `work/pac-complete-implementation-20261227`  
**Start / rollback anchor:** `50e78f626b46656f998ca0bdcb8ac8774eff46e7`  
**Last tested app source:** `4afe731e182175add4800586f5eaf6be92aa58cd`  
**App:** 2.22.20 · `com.washdesk.carwash.v53`

## Why this unit is required
UNIT-022B-01 and 02 now support append-only linked reversal events and an optional separately linked cash-refund ledger entry. Source review shows report consumers still treat gross original adjustment values as current totals and classify every `category: 'Staff Advance'` row as an advance issued. Consequently real refunds may be counted as new advances, reversal events are missing from daily/monthly views, and the same totals can differ between screen, PDF and Excel.

## Baseline findings at the start SHA
1. `buildDateWiseBusinessReport(dateKey)` in `car-wash-erp/index.html`:
   - Filters staff advance issues by issue date and counts cash recoveries by original receipt date.
   - Cash recovery detail rows use gross `item.amount`, not the linked net amount after reversal.
   - Does not return cash recovery reversals, salary offset reversals or real staff advance refund outflows.
   - Cash and online outflows omit the separate refund row.
2. Daily PDF and daily Excel consume that report object, so the same missing adjustment events flow into both exports.
3. `staffAdvanceReportHtml()` in `car-wash-erp/index.html`:
   - Counts gross monthly cash receipt rows and has no reversal/refund section or metrics.
   - Uses the date-aware balance helper for the balance figure, but receipt totals are gross, producing an internal mismatch.
4. `exportMonthlyBusinessReportPdf(month)`:
   - Includes `Staff Advance` refund rows in business expenses and counts all `Staff Advance` rows as issued advances.
   - Cash recovery detail is gross and reversal entries are absent.
5. `exportSalesExcel(fromDate,toDate)`:
   - Counts every `Staff Advance` expense row (including tagged refund outflows) as issued.
   - Includes gross cash recoveries and currently categorises every non-cash adjustment as salary adjustment, including the new salary-offset-reversal event.
6. `car-wash-erp/src/report-export.js` defines the daily/monthly/workbook output sheets; its current schemas lack explicit cash refunds and reversal columns/rows.
7. `car-wash-erp/scripts/pac-report-export-regression.mjs` and the Staff Advance regression are the focused test entry points. `npm run validate` already runs both.

## Scope
- Unify the period/event rules for daily and month-end reporting: original cash receipt and refund by actual transaction date; cash receipt reversal by reversal date; salary offset by allocated salary month for month-end balance; salary-offset reversal from its effective reversal date; real refund only when `refundIssued === true` and an actual refund ledger row exists.
- Distinguish gross receipts, receipt correction (non-refund), net cash recovery, salary offsets, salary-offset reversal and actual refund cash/bank outflow.
- Exclude tagged refund entries from `Staff Advances Issued` and operating expense totals. Show refunds in their own cash/bank outflow lines.
- Reconcile opening outstanding, issued, net cash recoveries, net salary offsets, adjustment reversals and closing balance for staff/month.
- Update daily PDF, daily Excel, monthly PDF, general Excel and staff advance reconciliation view consistently.
- Keep cash refunds as cash/bank outflows, not ordinary operating expenses; salary offset reversals are non-cash.
- Preserve source events and historical as-of balances. No gross source row will be overwritten.

## Expected test fixtures
- Cash advance: issue ₹500, cash recovery ₹200 on day D1, reverse ₹50 on D2:
  - As of D1 outstanding ₹300, cash recovery ₹200, cash refund ₹0.
  - As of D2 outstanding ₹350, net recovery ₹150.
  - With `refundIssued=false`, no cash/bank refund outflow is added.
  - With `refundIssued=true` and an actual linked expense row ₹50, show refund outflow ₹50 exactly once; the expense must not increase issued advances or business operating expenses.
- Salary advance: issue ₹500, November salary offset ₹200, reversal ₹75 on 5 December:
  - November 30 closing outstanding remains ₹300.
  - December 5 balance reflects net offset ₹125 and closing outstanding ₹375.
  - The ₹75 reversal appears separately as a non-cash salary-offset reversal; it is not a new cash payment.
- Multiple staff, multiple cash methods, month boundary, date range, duplicate IDs and 0.01 paise precision.
- Verify daily summary/PDF/Excel agree for each date and month-end PDF/Excel agree for the same selected month.

## Files in scope
- `car-wash-erp/index.html`: `staffAdvanceReportHtml`, `buildDateWiseBusinessReport`, daily PDF/Excel projections, monthly PDF projection and `exportSalesExcel`.
- `car-wash-erp/src/report-export.js`: report sheet schemas and money columns.
- `car-wash-erp/scripts/pac-report-export-regression.mjs`: daily/monthly workbook contract regression.
- `car-wash-erp/scripts/pac-staff-advance-recovery-regression.mjs`: event calculation/report source regressions.
- `car-wash-erp/package.json`: only if separate focused test inclusion is necessary.
- Related checkpoint/status/functional inventory files.

## Must not change
- No production database migration or business-data write.
- No new accounting tables or destructive schema changes.
- No changes to source recovery, issue or reversal event history.
- No changes to customer invoices, purchases, expenses outside the tagged staff advance refund classification.
- No deployment, production promotion, PR merge, signing or Owner UAT claim.

## Status and next step
**STARTED — no UNIT-022B-03 application source changes at this checkpoint.**  
First implement a pure report projection helper and test the cash/salary event fixture. Then update each report/export consumer in small isolated commits, run focused tests and full validation, build both platforms, and make a separate finish checkpoint commit.
