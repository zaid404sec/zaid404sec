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

# HISTORICAL BATCH 01 SOURCE-COMMIT NOTES (pre-CI checkpoint; retained for audit)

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
