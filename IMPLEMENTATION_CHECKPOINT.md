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

# LIVE RESUME OVERRIDE — UNIT-015 BATCH 01 COMMITTED / CI PENDING

Latest source head: \`1753ee626c3f68900507e5b492915a363453c758\`.
Read \`AI_HANDOVER/PR129_UNIT_015_SOURCE_BATCH_01_CHECKPOINT_2027-01-01.md\` before continuing.
Start checkpoint: \`db08edcd6ab53d2625fef73b55c57743477b0fed\`; app change: \`2b222685189d5223293cf682e01e867aefdb5bb6\`; inventory/date fix: \`1753ee626c3f68900507e5b492915a363453c758\`.
UNIT-015 multi-line creation source is committed; exact-head CI and a new APK/EXE are pending. Do not use UNIT-014 binaries as a UNIT-015 build. Functional audit has 716 declared controls, including 19 new purchase controls, each NOT TESTED. Verify CI and resume from the latest head; do not reapply the source patch or reset branch history. UNIT-016 and UNIT-017 remain out of scope.


---

# LIVE CHECKPOINT OVERRIDE — UNIT-015 IN PROGRESS — 1 JANUARY 2027

Read \`AI_HANDOVER/PR129_UNIT_015_PURCHASE_UI_START_2027-01-01.md\`; current start head \`fdbef4a95dc4fcbabc896c0561287581c5185763\`, branch \`work/pac-complete-implementation-20261227\`, PR #129 remains OPEN/DRAFT/UNMERGED. Complete multi-line purchase creation UI, paise totals, per-line stock movements and one Owner-online atomic save with snapshot rollback. Keep UNIT-016/017 actions out of scope. Do not reset, force-push, deploy or mark untested device controls PASS. Re-fetch the live head before writes. UNIT-014 finish checkpoint remains in \`AI_HANDOVER/PR129_UNIT_014_FINISH_CHECKPOINT_2027-01-01.md\`.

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

# LIVE RESUME OVERRIDE — UNIT-013 COMPLETE / UNIT-014 NEXT — 1 JANUARY 2027

- Repository: `zaid404sec/zaid404sec`.
- PR: #129 — Open / Draft / Unmerged. Do not merge or promote production.
- Branch: `work/pac-complete-implementation-20261227`; base: `work/prime-auto-care-2.22.3-release`.
- Latest tested application source SHA: `2d26d636360b276368abb17901453a00fc7866cd`.
- UNIT-013 start checkpoint: `b6e06c1b13be0a075b7db86b245b5cb6f919d694`.
- UNIT-013 finish checkpoint file: `AI_HANDOVER/PR129_UNIT_013_FINISH_CHECKPOINT_2027-01-01.md`; checkpoint commit: `3f4601dd014b1fd221e49365fe2d2ca4d28365fd`.
- Exact-source CI: Installer #1712 PASS, Website #766 PASS, Local AI/PostgreSQL #391 PASS. Build artifacts and SHA-256 are in the finish checkpoint.
- UNIT-013 added Owner-only online vehicle Edit/Archive/Restore and retry-safe Add, lifecycle history, active vehicle filtering, archive-only behavior, stable ID loyalty, gated archive registration migration and disposable PG tests. Production migration was NOT applied.
- Control inventory: 697 controls, all physical statuses remain NOT TESTED; 0 physically accepted. Automated test/build success does not change UAT status.
- Android APK is debug-signed; Windows EXE unsigned. Do not install over existing production app, uninstall or clear data.
- Production payment and CRM tables/RPCs/functions remain absent on read-only recheck. No production migration, DDL, business-data write, deployment promotion, customer message or PR merge was performed.
- **NEXT_UNIT: UNIT-014 — Backwards-compatible multi-line purchase data model.** Before coding, inspect all current purchase record shapes, stock movement/reconciliation, supplier payment history, sync/merge, RLS, backup/restore and every report/export consumer. Preserve legacy one-item purchases. Start with a schema/design checkpoint and isolated tests; do not begin UI until the parent/child representation and atomic merge behavior are tested.
- Read `AI_HANDOVER/PR129_UNIT_013_FINISH_CHECKPOINT_2027-01-01.md` and the 1 January Owner implementation pack before continuing. Re-fetch PR HEAD and current CI first.

---
# LIVE SESSION OVERRIDE — 1 January 2027 · UNIT-013 STARTED

- PR #129 is Open / Draft / Unmerged. Do not merge.
- Branch: `work/pac-complete-implementation-20261227`; base: `work/prime-auto-care-2.22.3-release`.
- PR HEAD before start-checkpoint: `64e621fb1b6b68e11866f421b635f95abde0dc16`.
- UNIT-013 start checkpoint commit: `b6e06c1b13be0a075b7db86b245b5cb6f919d694` (`AI_HANDOVER/PR129_UNIT_013_START_2027-01-01.md`). The branch HEAD has advanced through this documentation-only checkpoint; re-fetch live HEAD before any source write.
- Latest application source baseline: `6e1e2aa6306264ca550c257df22816d3995c8acc` (v2.22.20; Android `com.washdesk.carwash.v53`). Later commits through `64e...` were documents only.
- Exact-source CI: installer #1689 PASS, website #743 PASS, Local AI/PostgreSQL #355 PASS. No physical Android/Windows UAT; 667 controls all NOT TESTED, 0 accepted.
- Current unit: UNIT-013 Customer Vehicle Edit / Archive / Restore. The source gap and production canonical `washdesk_sync.payload->vehicles` schema, server Owner-only merge and existing all-vehicles duplicate guard were inspected. The unit has not yet changed application source or production schema.
- Production was queried read-only only. No production migration, SQL DDL, business data, deployments, outbound message or Owner financial action.
- Use additive gated migration + disposable PostgreSQL test; implement UI on same stable vehicle ID; archive only, no permanent delete; require online Owner cloud commit and retain same operation ID across unconfirmed retries. Preserve old invoice/booking snapshots.
- Exact start instructions and rollback rules: `AI_HANDOVER/PR129_UNIT_013_START_2027-01-01.md`.

---
# IMPLEMENTATION CHECKPOINT

**Project ID:** PAC-PR129-20261229  
**Batch state:** BATCH-005 COMPLETE (source regression and CI scope only); BATCH-006 is next  
**PR:** https://github.com/zaid404sec/zaid404sec/pull/129 — Open / Draft / Unmerged  
**Branch:** `work/pac-complete-implementation-20261227`  
**Base branch:** `work/prime-auto-care-2.22.3-release`  
**Verified application source commit:** `6fbeafba74d8f3563ba969086c9429907932c8b4`  
**Latest CI:** run #1479 — https://github.com/zaid404sec/zaid404sec/actions/runs/52679287565 — SUCCESS  
**Application:** 2.22.20 · Android package `com.washdesk.carwash.v53`

## BATCH-005 completed evidence

- `npm run validate`: PASS on the exact application source commit `6fbeafba74d8f3563ba969086c9429907932c8b4` in CI #1479.
- Android job: PASS; compiled manifest reports `com.washdesk.carwash.v53`, version 2.22.20; compiled DEX verifies early WhatsApp Business plugin registration; debug APK artifact uploaded.
- Windows job: PASS; x64 NSIS installer built and uploaded.
- Booking Edge Function type-check and public booking configuration/availability smoke: PASS, **read-only only**.
- Full source/handover/release-package job: PASS.
- Financial handler source regression: PASS for expense void, invoice cancellation, ordinary receipt reversal, supplier purchase cancellation and inventory archive/restore, using controlled isolated/in-memory fixtures.
- Test harness corrections are on commits:
  - `946f2c74aa9aed9a1f8cb1e0ecac6c361f721699` — deterministic application `id()` helper injected into purchase cancellation fixture.
  - `9a0f8d0b96c1527f541ee065de987a465147dfa9` — expected purchase cancellation message aligned with actual handler.
  - `6fbeafba74d8f3563ba969086c9429907932c8b4` — actual active expense filter helpers injected into payroll validator VM.
- No production DB writes, financial writes, Supabase migrations, Vercel promotion, outbound messages or PR merge.

## Candidate build manifest

- Source commit: `6fbeafba74d8f3563ba969086c9429907932c8b4` (same verified source SHA used by CI #1479).
- APK: `Prime-Auto-Care-2.22.20-debug-test.apk`, 57,846,907 bytes, SHA-256 `294753516ff02dce4f452a45a3f4c09cf9b62dba3eabadba911c3545e7411c13`; package `com.washdesk.carwash.v53`, versionCode 22220; debug-signed only.
- EXE: `Prime-Auto-Care-Setup-2.22.20-x64.exe`, 107,741,324 bytes, SHA-256 `e1ed011f585e52e48f21b3eb9e52c654e869fdaaf5ed592772ccf2dacc61449b`; unsigned x64 NSIS installer.
- Android artifact ID 18209964728: https://github.com/zaid404sec/zaid404sec/actions/runs/52679287565/artifacts/18209964728
- Windows artifact ID 18211062971: https://github.com/zaid404sec/zaid404sec/actions/runs/52679287565/artifacts/18211062971
- Local artifact manifest: `PAC-PR129-BATCH005-Artifact-Manifest.json`; SHA256 sums: `PAC-PR129-BATCH005-SHA256SUMS.txt`.
- These are **test candidates, not release-ready installers**. Do not overwrite the existing production installation until signing compatibility/update behavior is verified.

## Not accepted / still blocked

- All 645 rows in `docs/functional-audit/button-inventory.csv` remain NOT TESTED; 0 / 645 physically accepted.
- No physical Android or Windows interaction/installation test was performed.
- A true booking creation -> backend persist once -> APK/EXE display test was not performed.
- Booking Accept/Decline persistence on physical clients remains NOT TESTED.
- CI logs state `FIREBASE_GOOGLE_SERVICES_JSON_BASE64` is blank. FCM config was skipped; closed-app push cannot be tested in this run. Last recorded production read-only snapshot showed 0 active booking push tokens and 0 active booking devices.
- Android release signing key/password and Windows code-signing certificate are not configured.
- Finance tests are isolated source harnesses, not live Supabase ledger reconciliation or Owner UAT.
- Owner physical acceptance, backup/restore rehearsal and staged-production controls remain pending.

## Exact next task — BATCH-006

Start with Android physical tap/hit-testing and full booking acceptance, using a safe test environment and without uninstalling/replacing the existing app. Record each control's platform, selector/identifier, action result, persistence result, refresh result and evidence. Continue the audit module-by-module; never mark controls PASS from source inspection or CI compile alone.

## Resume protocol

1. Read this checkpoint, `IMPLEMENTATION_STATUS.md`, `RELEASE_CHECKLIST.md`, `docs/functional-audit/button-inventory.csv` and `docs/functional-audit/module-test-matrix.md`.
2. Fetch live PR #129 metadata and reconcile the exact current branch HEAD; this checkpoint is a source-of-truth record, not permission to assume the ref has not moved.
3. Inspect newer commits, CI results and uncommitted/local changes before editing.
4. Continue only on `work/pac-complete-implementation-20261227`; never reset, overwrite, force-push, discard or recreate existing work.
5. Do not merge PR #129 or perform production-affecting operations without the required owner approval.

## BATCH-001 — permanent audit and continuity files

## BATCH-001 — permanent audit and continuity files
- Added IMPLEMENTATION_STATUS.md, IMPLEMENTATION_CHECKPOINT.md and RELEASE_CHECKLIST.md.
- Added docs/functional-audit/button-inventory.csv and module-test-matrix.md.
- Added pac-functional-audit-regression.mjs to npm run validate.
- Baseline inventory was 639 source declarations; source declarations are not runtime instances.

## BATCH-002 — actual-source navigation and Bookings renderer harness
- Extracted and exercised the actual click dispatcher, setPage(), render() and bookings() source using a stub DOM.
- Verified rendered Bookings identity, title/active-navigation state and booking row actions under the harness.
- This did not count as physical Android/Windows acceptance.

## BATCH-003 — shared interaction defects
- Removed duplicate per-render [data-nav] listeners; navigation is owned by the one document-level dispatcher.
- Added preventDefault for form-contained data-action buttons already handled by the delegated app dispatcher, avoiding a second native form submission.
- Added regression coverage for one render per navigation click, default-submit prevention, route diagnostics and the guarded Staff Attendance Messaging listener.
- Android and Windows packaging plus backend checks passed in CI run #1435 on the BATCH-003 source checkpoint. These were not physical app acceptance tests.

## BATCH-004 — P0 Booking workflow and form hardening
- Added per-booking View details action and row-body detail opening; added escaped details modal fields and close action.
- Corrected booking summary semantics: Today, Waiting confirmation, Confirmed, Active. Confirmed count now matches the confirmed-only query; Active includes confirmed + rescheduled.
- Added server API mapping for Active -> confirmed + rescheduled.
- Changed Owner-facing Reject button text to Decline while preserving backend status value rejected.
- Queued a forced booking refresh requested during an in-flight fetch so the latest filter is not dropped.
- Added source regression for actual Booking renderer, details modal, Active query mapping, atomic status RPC/permission path, in-flight refresh, and actual client Accept/Decline handler with reason and refresh.
- Updated source inventory to 641 declarations: 286 buttons, 36 form blocks, 244 inputs, 60 selects, 15 textareas. Added PAC-BUTTON-HTML-0270 and PAC-BUTTON-HTML-0271; both remain NOT TESTED.
- Made all 18 previously implicit form-contained Save/Record buttons explicitly type=submit. Added a regression that rejects any newly introduced untyped button inside a form.
- Static source scan mapped all 56 literal data-action tokens to dispatcher branches. This is not functional PASS evidence.
- Source commits include:
  - b39ea8094b535dd103cc0f29813c2b3266b12769 — Booking details, Active filter, queued refresh.
  - caf9b2d5ae6ae6f5377090a548b7296eb69436d2 — API Active query.
  - fe90f4717ee9c6f250d7e596d471e41d3382bc7f — Booking workflow source regression.
  - 8069d216ebf852ae0710643e793ba512f930f284 — inventory additions.
  - cd0d7e0c86966669e2ccac4dc6648439bc11ca8a — Decline label.
  - 05ec887e92e7c8df8f12aaa5545784d362a5390f — explicit submit types.
  - b6abfcb2fb38a2cbc630a9332e2f044be9f9f27d — form-type audit and corrected scan.
  - Further test-only commits update dispatcher locators, Decline assertions and client decision coverage; see GitHub history on this branch.

## BATCH-004 CI and artifact evidence
- Latest tested source commit: `b6abfcb2fb38a2cbc630a9332e2f044be9f9f27d`.
- CI run #1459 completed SUCCESS: https://github.com/zaid404sec/zaid404sec/actions/runs/52590294045
  - Android APK job: SUCCESS.
  - Windows NSIS installer job: SUCCESS.
  - Booking Edge Function type-check + read-only booking availability smoke: SUCCESS.
  - Source/handover/full release package job: SUCCESS.
- Public website checks run #513 passed: https://github.com/zaid404sec/zaid404sec/actions/runs/52590294057. No deployment or promotion.
- APK: `Prime-Auto-Care-2.22.20-debug-test.apk`, 57,845,643 bytes, SHA-256 `050fcf56e2cb36d78745f4c24cd0068a628f4e32cbc1dcad8f289a7d693e1755`. Compiled package ID `com.washdesk.carwash.v53`, version `2.22.20`, versionCode `22220`. Debug-signed; original production signing secrets absent.
- Windows: `Prime-Auto-Care-Setup-2.22.20-x64.exe`, 107,740,359 bytes, SHA-256 `84827830db6811186f52fe8ac89de5da8588027bb1a3c5da2ae8e6d04712778e`. PE identified as Nullsoft/NSIS x64 installer; unsigned (no Authenticode certificate table).
- Manifest: `/mnt/data/PAC-PR129-BATCH004-Artifact-Manifest.json`, SHA-256 `620a9e69baba2a298a8263479445d511e82f07d9a6c0b758d112f694538a5486`.
- CI artifact metadata binds both binaries to source SHA `b6abfcb2fb38a2cbc630a9332e2f044be9f9f27d`. Documentation-only commits subsequently advanced PR branch HEAD; no app code changed after that tested source SHA.

## Production read-only snapshot
Project: jkjudmkqaebrgllemris.
- 24 booking rows: 2 pending, 14 completed, 4 cancelled, 4 rejected.
- 50 booking notification events; 9 booking-created events in the preceding 30 days.
- 0 active booking push tokens; 0 active booking devices.
- public.pac_update_booking_status_and_notify exists with the expected six arguments.
- No production booking/payment/customer/inventory data was changed. No test booking was inserted.

## Acceptance boundaries
- Inventory: 641 source declarations; **0 / 641 controls have been physically tested and accepted**. All rows remain NOT TESTED.
- Booking source harness PASS is not proof of a real website booking, database persistence, physical button taps, or cross-device sync.
- Android background/closed-app push is BLOCKED: Firebase configuration absent and production currently has zero active push tokens/devices.
- Physical Android and Windows testing, signing compatibility, data preservation, financial reconciliation and Owner UAT remain pending.
- PR #129 remains Draft/Open. No merge, production deployment, production migration, outbound customer messaging or production database write was performed.

## Exact next task — BATCH-005
1. Continue the 641-control audit with financial forms and CRUD actions: Save/Edit/Update, Delete/Cancel, payment reversals, customer outstanding allocation, inventory/purchase stock movements, expense ledger recalculation and exports.
2. Add source-level behavioral tests for the actual financial client handlers using isolated transaction fixtures; never touch production data.
3. Obtain physical Android and Windows Owner UAT. Validate side/bottom navigation, booking list/details/actions, real booking sync, background/locked notifications, APK update behavior and EXE install/upgrade/data preservation.
4. Resolve Android production signing certificate/keystore and Windows Authenticode publisher certificate through secure GitHub secrets/configuration; do not paste secrets in chat.
5. FCM remains BLOCKED until valid Firebase Android config/server credentials are configured and an authorised active device/token is registered. Do not claim background notifications work before device evidence.
6. Do not mark any controls PASS from source-only tests. Keep all 641 status entries NOT TESTED until platform-level evidence is recorded.
7. Maintain this PR #129 branch and update checkpoints after each verified batch.

## Resume protocol
1. Read this checkpoint, IMPLEMENTATION_STATUS.md, RELEASE_CHECKLIST.md and both functional-audit files.
2. Fetch live PR #129 metadata; use actual branch HEAD, not this remembered SHA.
3. Inspect any newer commits and local/remote changes before editing; never reset, overwrite, force-push or discard work.
4. Continue only on PR #129 branch work/pac-complete-implementation-20261227.
5. Run focused regression tests and latest-head CI for each source change.
6. No production migration/deployment, PR merge or live customer messaging without required Owner approval.

No production data, Supabase migration, Vercel deployment, outbound message or PR merge was performed in BATCH-004.


---

## UNIT-012 — 1 January 2027 — directives integrated

- Parent PR head: `ec9f2581190dd411da91a64f63f634be94678efa`; branch `work/pac-complete-implementation-20261227`; PR Open / Draft / Unmerged.
- Added `AI_HANDOVER/PR129_MASTER_EXECUTION_DIRECTIVE_2027-01-01.md` and dedicated accounting, purchase/collection and customer-vehicle specifications.
- Source-confirmed gaps: vehicle Edit/Remove absent; purchase form is single-item-per-record, not multi-line.
- Parent CI: installer #1687, website #741 and local AI/PostgreSQL #353 SUCCESS; these are CI only, not physical acceptance.
- Inventory: 667 rows, all NOT TESTED; 0 physically accepted.
- Documentation validation PASS. App regression NOT RUN because app source did not change.
- No production data/schema/migration/function/deployment changed.
- **NEXT_UNIT: UNIT-015 — multi-line purchase creation UI and atomic line-wise stock posting.**

---

## UNIT-017 — 1 January 2027 — source and automated validation complete

# UNIT-017 — Supplier payment and purchase lifecycle controls — 1 January 2027

## Durable source checkpoint
- PR #129 remains Open / Draft / Unmerged.
- Branch: `work/pac-complete-implementation-20261227`
- Source commit: `d77dc4ebf5094f710c5eaef40f13104bbabf3b48`
- Validation runner commit: `257a8d8efab2f8f1dc0cc8d732bb5e10d4911b37`
- Previous Unit016 finish checkpoint: `3926bb35953e0c37dc0894f9d1f011e48e5c505f`
- App version/package at this checkpoint: 2.22.20 / `com.washdesk.carwash.v53`.

## Implemented source scope
1. Separate supplier-payment receipt records with stable IDs, integer-paise amounts, method/date/reference/note, no-overpayment validation, idempotency and online Owner cloud confirmation/rollback.
2. Linked correction as reversal plus replacement; originals stay in history; duplicate reversal is rejected.
3. Multi-line purchase edit preserving parent/line IDs and payment history; append-only stock compensation for old and changed lines; stable movement anchors for repeat edits; weighted-average valuation; rejects incomplete or inconsistent source movements and protected downstream/later-stock dependencies; one Owner-only atomic mutation boundary.
4. Separate cancellation and permanent-delete actions. Cancellation requires unpaid/no protected downstream dependencies and appends stock compensation with reason/audit. Permanent delete is only for eligible never-paid, unedited and unreferenced mistakes, with before-image audit and durable sync tombstone.
5. Non-stock-tracked product lines do not change stock quantity/value.
6. Dated cash/online outflows use actual supplier receipts, not the full credit purchase voucher; undated legacy opening payments are excluded from dated totals.
7. Control inventory adds 20 records, taking the tracked inventory to 751.

## Changed source
- `car-wash-erp/index.html`
- `car-wash-erp/package.json`
- `car-wash-erp/scripts/pac-financial-actions-regression.mjs`
- `car-wash-erp/scripts/pac-purchase-correction-regression.mjs`
- `car-wash-erp/scripts/pac-purchase-model-regression.mjs`
- `car-wash-erp/scripts/pac-purchase-v2-ledger-regression.mjs` (new)
- `car-wash-erp/scripts/pac-report-export-regression.mjs`
- `car-wash-erp/scripts/validate-app.mjs`
- `car-wash-erp/src/purchase-model.mjs`
- `car-wash-erp/src/report-export.js`
- `docs/functional-audit/button-inventory.csv`

## Automated verification
- Full `npm run validate`: PASS in Actions run [#53167542709](https://github.com/zaid404sec/zaid404sec/actions/runs/53167542709).
- Before applying the patch, the guarded runner verified the live ancestor, all 10 exact Unit016 baseline Git blob hashes, all 18 payload chunk Git hashes, SHA-256 of base64/compressed/patch payloads, patch apply check, and the exact 11-file source change set.
- The full suite passed the Unit017 supplier-payment ledger regression, purchase corrections/model/report regressions, 751-control source audit, inventory creation, billing, booking, staff advance/payroll, AI CRM, customer-payment/vehicle, backup, UI/UX, public website link and booking source checks.
- The test runner bound reporting to the real purchase-model exports and generated the same PWA/icon assets required by the installer workflow.
- Tests ran after patch application in the guarded runner; the source commit contains the same validated application changes and removes only the temporary transfer files/workflow.

## Acceptance boundaries
- UNIT-017: SOURCE + FULL AUTOMATED VALIDATION PASS.
- Supplier/customer live RPC transactions and production migrations: NOT TESTED; migrations unapplied.
- Android control inventory: 751 NOT TESTED; Windows: 746 NOT TESTED + 5 Android-only N/A; 0 physically accepted.
- APK/EXE built from this Unit017 source commit: NOT YET VERIFIED. Do not relabel the prior Unit016 v2.22.20 binaries as Unit017 artifacts.
- Physical Android/Windows interaction, customer-to-booking-to-invoice-to-payment walkthrough, live ledger reconciliation, signed production builds, and Owner acceptance: NOT TESTED/BLOCKED.
- No production data/DDL/migration, deployment, external message or PR merge occurred.

## Next unit
UNIT-018 — strengthen and independently verify the existing saved-invoice later-payment path using a disposable PostgreSQL regression: ₹1,000 invoice, ₹400 + ₹300 partial receipts, reverse one ₹300 receipt, validate due/status/allocations/cash-bank reports and idempotent retry. Existing UI/RPC source is present; do not duplicate it or apply a production migration without the full approval gate.

---

## UNIT-018 — 1 January 2027 — saved-invoice later-payment verified

# UNIT-018 FINISH CHECKPOINT — SAVED-INVOICE LATER PAYMENT — 1 JANUARY 2027

## Durable source/test checkpoint
- Repository: `zaid404sec/zaid404sec`; PR #129 remains Open / Draft / Unmerged.
- Branch: `work/pac-complete-implementation-20261227`
- UNIT-018 source/test commit: `e63f6c7a2997de868992fa80628feafd565f4c03`
- Start / rollback anchor: `0817c0df2f699f4fef56efb9b4080f4b8aff2c87`
- Application implementation baseline: UNIT-017 source `d77dc4ebf5094f710c5eaef40f13104bbabf3b48`
- App package: `com.washdesk.carwash.v53`; current candidate version 2.22.20.

## Scope and implementation disposition
The handoff's existing saved-invoice later-payment implementation was retained; this unit did not create a parallel payment path or change production RPC logic. The existing invoice form shows original invoice amount, received amounts/balance, exposes receipt history, and submits linked customer payment to the canonical online Owner-only RPC with stable payment ID/idempotency and rollback on failure. Reversal continues through the dedicated canonical reversal RPC and preserves audit history.

New acceptance/test assets committed:
- `car-wash-erp/scripts/pac-invoice-later-payment-acceptance.sql` (new isolated PostgreSQL scenario)
- `car-wash-erp/scripts/pac-customer-payment-migration-test.sql` (includes the UNIT-018 script with psql `\\ir`)
- `car-wash-erp/scripts/pac-customer-payment-regression.mjs` (full source regression asserts the exact acceptance SQL is present)

## Exact disposable PostgreSQL test results
The isolated database test executes after the existing migration/RLS/FIFO tests and exercises the existing functions from the migration:

1. Creates a saved invoice for ₹1,000 with no receipt.
2. Collects ₹400 cash; retries the same payment ID and idempotency key; confirms only one transaction header is created.
3. Collects ₹300 UPI; verifies net paid ₹700 and due ₹300.
4. Reverses the ₹300 receipt with a reason; retries reversal and the same receipt; confirms both are idempotent and the reversed receipt cannot be reposted.
5. Verifies net paid ₹400 and due ₹600; both original receipt rows remain in the invoice payment history; one reversal audit event exists; cash is ₹400 and active UPI is ₹0 (reversed ₹300 excluded).
6. Creates a second saved ₹1,000 invoice and collects ₹400 cash + ₹600 bank transfer; verifies net paid ₹1,000, due ₹0, exactly two posted receipt rows, cash ₹400 and bank ₹600.

Confirmed run evidence:
- [Push Local AI / PostgreSQL validation #53168661640](https://github.com/zaid404sec/zaid404sec/actions/runs/53168661640) — SUCCESS.
- [PR Local AI / PostgreSQL validation #53168666625](https://github.com/zaid404sec/zaid404sec/actions/runs/53168666625) — SUCCESS.
- Job log for PostgreSQL job `164645457932` explicitly prints: `PASS: UNIT-018 saved-invoice ₹1,000 later-payment, partial balance, reversal, idempotent retry, history and daily cash/bank reconciliation.`
- The same PostgreSQL workflow also passed existing customer-collection FIFO, partial/manual allocation, overpayment, reversal, idempotency and Owner-only RLS tests.
- [Public website and live booking checks #53168666615](https://github.com/zaid404sec/zaid404sec/actions/runs/53168666615) — SUCCESS (read-only public checks).
- [Installer workflow #53168666602](https://github.com/zaid404sec/zaid404sec/actions/runs/53168666602) — in progress at checkpoint creation; its Android `Validate app syntax and business calculations` step passed, but final APK/EXE artifact completion and hashes are not yet confirmed.

## Acceptance boundary
- UNIT-018: source acceptance coverage + disposable PostgreSQL execution + full app source validation step: PASS.
- Production Supabase schema/data, actual customer receipts, physical Android/Windows flows, accounting live reconciliation and Owner acceptance: NOT TESTED; no production migration/write occurred.
- Android functional control inventory: 751 NOT TESTED. Windows 746 NOT TESTED + 5 platform-only N/A. Zero physical controls accepted.
- Do not claim release completion from test pass. Build artifacts from UNIT-018 commit remain pending until Installer run #53168666602 completes and each package is extracted, identified and hash-verified.
- No Vercel production deploy, PR merge, real customer message, or production payment was performed.

## Next unit
UNIT-019 — independently verify the existing combined customer outstanding collection against the handoff's exact multi-invoice allocation example: ₹2,650 total due, ₹2,000 received, deterministic FIFO allocation / optional Owner manual allocation, ₹650 left due, one receipt header, no duplicate allocation on retry; reconcile each invoice and cash/bank reports using the disposable PostgreSQL database.

---

## UNIT-019 — 1 January 2027 — combined outstanding acceptance

# UNIT-019 FINISH CHECKPOINT — COMBINED CUSTOMER OUTSTANDING — 1 JANUARY 2027

## Source checkpoint
- PR #129: Open / Draft / Unmerged.
- Branch: `work/pac-complete-implementation-20261227`
- Source/test commit: `8805958232920cbce1d4b9d0c948b873016d1435`
- Start anchor: `4b0a15...` (see preceding UNIT-019 start checkpoint).
- Existing canonical collection UI and RPC retained; additive SQL acceptance only.

## Implementation and evidence
- Exact combined due ₹2,650 across ₹1,000 / ₹1,000 / ₹650 invoices.
- FIFO one ₹2,000 Cash receipt creates one header, two oldest-invoice allocations ₹1,000 + ₹1,000, leaves ₹650 on third invoice; same payment/idempotency retry creates no duplicate header, event or children.
- Manual one ₹2,000 Bank Transfer receipt allocated ₹1,000 / ₹650 / ₹350; per-invoice due ₹0 / ₹350 / ₹300; combined due ₹650.
- Verifies allocation_details, canonical payment child rows, customer due, dated Cash and Bank totals, invalid duplicate invoice / foreign invoice / mismatched sum / overpayment atomic rollback.
- Push Local AI/PostgreSQL run #53169710910 PASS; PR Local AI/PostgreSQL run #53169715214 PASS; public website/live booking read-only run #53169715210 PASS.
- Installer run #53169715227 SUCCESS on the exact PR head.

## Build evidence from installer run #53169715227
- Manifest PR head: `8805958232920cbce1d4b9d0c948b873016d1435`; workflow checkout merge SHA `2fad6313063867dc9fff994c04ba91b96b70b938`.
- APK: `Prime-Auto-Care-2.22.20.apk`, 57,885,235 bytes, SHA-256 `1d3324439a1cfc83321686f8a894e017d9107d9e66ec4208fe51b23ccbd013f6`, package `com.washdesk.carwash.v53`, debug signing variant.
- Windows: `Prime-Auto-Care-Setup-2.22.20-x64.exe`, 107,759,364 bytes, SHA-256 `d10bd548c839e85e94b0194def43e4f363bb7a1d9dc6247a7d19fa31bba0283a`, Electron Builder NSIS x64 target. Unsigned: no Authenticode certificate supplied.
- Full release package SHA-256 (outer artifact ZIP): `c268cf6db3370569529cd16b96116b90eb8eef97116199f8b801a40858f5ea16`.
- Source artifact SHA-256: `4bdcb823419851c2c9de677cce822f6c28f3a08e2a296e042bcb35f4ef1f5cca`.
- Handover artifact SHA-256: `d88ff4a0359664866093ea1fd1b4134c9f9827a0b6eb0592c9e30db4abbef311`.
- Internal release manifest and SHA256SUMS checked; inner APK/EXE checksums match manifest and sums.

## Limits
- Build files are development/debug packages, not production Android-key or Authenticode signed. Physical installations and Owner UAT remain NOT TESTED.
- Public website/booking only read-only smoke checks; no new production deployment and no synthetic write booking.
- No production migration, production customer data write, real payment, messages or merge.
- Platform functional register remains 751 Android NOT TESTED; 746 Windows NOT TESTED + 5 platform-only N/A; zero physically accepted.

## Next
UNIT-020 — in-context + Create Service inside New Bill; preserve customer/vehicle/existing lines, Owner price approval, applicability/duplicate/rollback tests, stable ID and immutable invoice snapshots.


---

# PR-129 STEP 0 — LIVE STATE RECONCILIATION
**Date:** 2 January 2027 · **Repository:** `zaid404sec/zaid404sec` · **PR:** #129 OPEN / DRAFT / UNMERGED
**Branch:** `work/pac-complete-implementation-20261227` · **Base:** `work/prime-auto-care-2.22.3-release`
**Verified live head before this docs commit:** `a7f08fc0ee1ecc2cf318afbef822b8cc3e309fa9` (40 characters)
**Last application source commit:** `5bc4701579209da8ace9d589682861ee8d6e00fa`
**App:** 2.22.20 · Android package `com.washdesk.carwash.v53`

## Repository reconciliation
The live branch was fetched before writing. Commit `a7f08fc0ee1ecc2cf318afbef822b8cc3e309fa9` is a direct child of `5bc4701…` and changes only `car-wash-erp/website/googledc93e5ae9fdb32b5.html`. Older status/checkpoint docs ended at UNIT-019 / UNIT-020 start. They are now reconciled from live commits and workflow results; no application source has been modified in Step 0.

## Unit status
- UNIT-020: in-context New Bill service creation, focused regression and validation are committed. See `PR129_UNIT_020_FINISH_CHECKPOINT_2027-01-02.md`. Source/CI PASS; physical and live Owner-cloud transaction acceptance NOT TESTED.
- UNIT-021: staff attendance WhatsApp draft queue, status tracking, regression, backup/sync integration and gated additive migration are committed. See `PR129_UNIT_021_FINISH_CHECKPOINT_2027-01-02.md`. Source/CI PASS; manual send/delivery and production sync NOT TESTED / NOT APPLIED.
- UNIT-022A: Staff Advance issue date/time/reference and validation committed with regression. See `PR129_UNIT_022A_FINISH_CHECKPOINT_2027-01-02.md`. Source/CI PASS; lifecycle reversal/register/month reconciliation remain UNIT-022B.
- Next unit: UNIT-022B — Staff Advance append-only reversal, register and monthly reconciliation.

## Evidence
- Installer [#53190456470](https://github.com/zaid404sec/zaid404sec/actions/runs/53190456470) SUCCESS on source `5bc4701…`: Android validation/APK, Windows x64 installer, Google Reviews/Booking Edge Function type-check, and source/handover/full-release packaging passed.
- Public website [#53190456492](https://github.com/zaid404sec/zaid404sec/actions/runs/53190456492) SUCCESS; Local AI/PostgreSQL [#53190456473](https://github.com/zaid404sec/zaid404sec/actions/runs/53190456473) SUCCESS on `5bc4701…`.
- Exact branch-head Local AI/PostgreSQL push run [#53246449216](https://github.com/zaid404sec/zaid404sec/actions/runs/53246449216) SUCCESS on `a7f08fc0ee1ecc2cf318afbef822b8cc3e309fa9`.
- The current head adds only the Search Console file. No full Android/Windows installer run was found on this exact head; latest installer evidence is for `5bc4701…`.

## Functional control inventory
`docs/functional-audit/button-inventory.csv` has **769 data rows, all 769 IDs unique**.
- Android: 769 NOT TESTED.
- Windows: 764 NOT TESTED + 5 N/A (Android-only dock).
- Overall status: 769 NOT TESTED. Physical acceptance: **0**.

## Search Console, Reviews and Vercel
- Exact file path: `car-wash-erp/website/googledc93e5ae9fdb32b5.html`; fetched body matches the 53-byte exact Owner string `google-site-verification: googledc93e5ae9fdb32b5.html`. Expected SHA-256: `d59ca90ef87928bd91ec5e8cada2bc23c862e60cb1b62d8aa79fd6fe9ab2398f`.
- Public root URL remains NOT VERIFIED. A previous HTTP 404 is reported in the Owner brief; current tools did not establish a successful unauthenticated HTTP 200 with byte-exact content.
- Vercel project `prime-auto-care` (`prj_TDEAylEd55OPJKN7oXgI7IoEFNAP`) includes `prime-auto-care-sigma.vercel.app`. Preview attempt for `a7f08fc0ee1ecc2cf318afbef822b8cc3e309fa9` failed with `git_info_fail`, deployment `dpl_45MRafRgtQfv2nY45knMk7YCJ9m7`.
- Existing production deployment remains `dpl_8t4tvEpqskuDZPraPAjg7aGLf3A8`, source `d3de566a568340fb58600e4a92dfc635e0efaefa` on `work/pac-uiux-full-redesign-20261219`. Retained as rollback candidate; no alias changed. Vercel root/build settings remain to be inspected before UNIT-026.
- Google Reviews is a separate integration. The live page states that review sync waits on Google API access; real credentials/review feed are not verified. Do not fabricate reviews or treat Search Console HTML as Google Reviews authorization.

## Release gates
- Version 2.22.20, package `com.washdesk.carwash.v53`.
- Installer run #53190456470 uploaded debug/development APK, unsigned Windows installer, source ZIP, handover ZIP, local-AI setup and full release package. Inner APK/EXE hashes have not been extracted/recomputed in this checkpoint; do not reuse older UNIT-019 hashes.
- Physical install/upgrade/data retention, all control interactions, Owner UAT, original Android signing key, Windows Authenticode, backup/restore rehearsal, production migration/security approval, FCM closed-app delivery, real booking writes, manual WhatsApp sends and PDF sample comparison remain pending.
- No production database write, migration, Edge Function deployment, website production deployment/promotion, external message, PR merge or history rewrite occurred.

## Next
Start UNIT-022B from this remote checkpoint. Inspect every consumer of Staff Advance adjustments in recovery, payroll, daily/monthly register, PDF/Excel and sync/backup. Add append-only reversal/correction events, deterministic date/month balance logic and isolated regression fixtures. Do not mutate live production records.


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

# UNIT-022B-02 FINISH CHECKPOINT — STAFF ADVANCE REVERSAL UI / HISTORY / IMMUTABLE ISSUE RECORDS

**Date:** 2 January 2027 (Asia/Kolkata)  
**Repository:** zaid404sec/zaid404sec  
**PR:** #129 — OPEN / DRAFT / UNMERGED  
**Branch:** work/pac-complete-implementation-20261227  
**Implementation source head tested:** 4afe731e182175add4800586f5eaf6be92aa58cd  
**Build workflow:** 53255045040  
**App:** 2.22.20 · Android package com.washdesk.carwash.v53

## Implementation commits
1. 1f4a8ace0dff3cd62c4e2f379f19979c8c446d73 — add the linked reversal form/history and block editing/deleting issued advances.
2. c2bffe0fb9589b3bb0b536d311de1a92191b54dc — correct register button data bindings.
3. a32c9d33e23e1484449dd87747073a52d0bdd2fa — reconcile the 780-control inventory and retain two retired controls.
4. 4afe731e182175add4800586f5eaf6be92aa58cd — update the full app validation to check immutable issue records and the new reversal workflow.

## Completed behaviour
- Staff advance history now lists direct cash recoveries, salary offsets (including legacy rows without IDs) and appended reversal events.
- An original adjustment with a remaining amount offers a Reverse remaining action.
- Reversal form captures date, amount, correction reason and optional correction reference. The validation from UNIT-022B-01 blocks invalid dates, pre-source dates, future dates, over-reversals, amounts beyond two decimals and short reasons.
- The original adjustment is retained. A separate reversal event is appended with stable operation ID and a link to the source adjustment.
- For cash recovery reversal, the Owner must choose whether money was actually returned to the staff member. If not, the receipt correction has no cash outflow. If a real refund was paid, the form requires method and transaction reference and appends a separate linked Staff Advance cash-ledger row.
- Salary-offset reversal is non-cash: it restores the advance balance and is recognised from the reversal date onward; it does not create a cash refund record.
- Failed local save restores the workspace snapshot; a duplicate submit in the same form is blocked.
- Issued staff advances are now permanent financial records: register no longer exposes Edit/Delete; legacy edit invocation is blocked; delete handler refuses to remove the advance or linked cash-ledger history. Corrections must be auditable.
- The source-only test suite now checks the reversal event path, cash refund linkage, delete/edit guards, reversal controls and staff ID attribute binding.

## Exact files changed in this sub-unit
- car-wash-erp/index.html
- car-wash-erp/scripts/pac-staff-advance-recovery-regression.mjs
- car-wash-erp/scripts/validate-app.mjs
- docs/functional-audit/button-inventory.csv
- docs/functional-audit/retired-controls.csv (new)

## Functional control register
- Active inventory: 780 rows with 780 unique IDs.
- Android status: 780 NOT TESTED.
- Windows status: 775 NOT TESTED + 5 N/A (Android-only dock).
- Overall status: 780 NOT TESTED. Physical acceptance remains zero.
- Two old register actions (Edit/Delete) were removed from the active interface. IDs PAC-BUTTON-HTML-0140 and PAC-BUTTON-HTML-0141 are retained in retired-controls.csv with status RETIRED.
- The 13 new form/history/register controls are individually inventoried and remain NOT TESTED.

## Exact-head automated checks
All checks below ran on PR head 4afe731e182175add4800586f5eaf6be92aa58cd:
- Installer workflow #53255045040 — SUCCESS:
  - full npm run validate, including 780-control inventory, Staff Advance source regression, reversal calculation tests and immutable issue checks;
  - Android APK build and package verification;
  - Windows x64 installer build;
  - Booking / Google Reviews Edge Function type-check and read-only availability check;
  - source, handover and full release package assembly.
- Public website workflow #53255045060 — SUCCESS.
- Local AI / PostgreSQL workflow #53255045058 — SUCCESS.
- A previous run failed on the legacy Edit/Delete expectation in validate-app; the assertion was updated to the new safe lifecycle and the final exact-head run passed. The earlier attempt did not change production or the live database.

## Development artifacts built from the same PR workflow run
The release manifest records PR head 4afe731e182175add4800586f5eaf6be92aa58cd, synthetic PR checkout SHA 2780b83ed92d80bca8554b95b4ab45cff0cf50f5, version 2.22.20, package com.washdesk.carwash.v53 and workflow #53255045040.

- APK: 57,896,595 bytes; SHA-256 0b7b3d4db64b5c6207b2a857f199dce29eb3e738e0adc0365dbef693fd7eddaa. Debug-signed because the original Android production keystore is not configured. Artifact ZIP digest: 16b7229afb5c1093a318a8b646fd09137e8ad72ff3300aca1a14d7116d40a0fe.
- Windows EXE: 107,765,713 bytes; SHA-256 ec7fdf6528620070e848c6ecc2703ec76063e0364d9da7cb6cda1dfc4d8dd50e. Build logs state that no code-signing certificate is configured and signing was skipped; the EXE is unsigned.
- Project source ZIP inner file: SHA-256 02d0b50125e342e47e1119ed23b1a6f0ef2c7b18640449a7eeda5a20ff3e3ecf. Artifact wrapper digest: 3aecba0a3ed9d08974beb6d1bcbe9d49121505b68893eb516f8b5f9eb3e53d7a.
- Complete handover ZIP inner file: SHA-256 677f46f76592dad9db63c2fdefcc804681d61338177386afec5bab5ca2721a76.
- Local AI automation ZIP: SHA-256 ac6aa614825fbad4dd7c1a6874e9c68f571cb63850132232cf9dc84a44d564b1.
- Full release ZIP inner file: SHA-256 c0e8db8995f063334dec87639284cc72c103d776952ae7b095818f9218ff1a43. Outer GitHub artifact digest: c66d688b6cf66136c8bd6942c3648fc6421dbc996e4d71f193ddaf5326e6dee2. Its manifest independently matches the APK/EXE size and hashes above.
- The release manifest explicitly says production deployment is not approved and Owner acceptance is not complete.

## Not complete / not physically tested
- Cash refund rows are now stored separately and linked, but the daily/monthly cash flow, staff register, PDF and Excel projections have not yet been updated to show the reversal/refund as separate lines. This is UNIT-022B-03.
- Payroll adjustment reversal integration beyond the net balance helper still needs complete statement and monthly export verification.
- Source tests and CI do not prove a persisted transaction on production, second-device conflict handling or a real refund.
- Android/Windows installation, touch/click behaviour and Owner UAT are NOT TESTED.
- No production migration, live business-data mutation, website deployment, PR merge or release promotion occurred.

**UNIT-022B-02 disposition:** source and automated checks PASS; reporting and physical/production acceptance remain pending.  
**Next exact unit:** UNIT-022B-03 — daily/monthly cash flow, payroll/register, PDF and Excel reconciliation for advance issues, net recoveries, salary offsets, reversals and actual refunds.
