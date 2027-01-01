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
