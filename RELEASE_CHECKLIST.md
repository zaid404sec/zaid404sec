# Latest verified checkpoint — UNIT-016 source/build candidate (1 January 2027)

- [x] UNIT-016: Purchase line `+ Create Item`, draft-preserving item master modal, normalized active name/SKU duplicate prevention, explicit unit conversions and retry-stable item ID/timestamp.
- [x] New masters start with zero quantity/opening stock/cost; purchase posting is the only stock entry point. Non-stock-tracked purchase rows do not affect stock quantities/value.
- [x] The exact Purchase header, voucher ID/time, every line ID and value, current focused line and selected row are restored after item save/cancel/failure.
- [x] Owner-only online canonical commit boundary and local snapshot rollback on local/cloud failure; no local-only success message.
- [x] Focused regression included in `npm run validate`; exact-head Android and Windows CI logs report the Unit016 test PASS.
- [x] Functional-control inventory has 731 rows: 731 NOT TESTED overall and Android, Windows 726 NOT TESTED + 5 Android-only N/A; 0 physically accepted.
- [x] Installer run #1735 / 53156632873 SUCCESS; APK + x64-target Windows installer and full package/handover built from PR head a6cf4a718243dd5a6f2ecec6786df40453329dbd / app 2.22.20.
- [x] Public website workflow #789 / 53156632864 PASS (read-only booking smoke test).
- [x] Local AI/PostgreSQL workflow #420 / 53156632894 PASS (disposable test databases).
- [x] APK inner SHA-256: `278666a4bbdbe71cd50a935b467f779cde30fe195d9f189e77090bee6fff4043` (57,876,219 bytes; DEBUG signed).
- [x] Windows EXE inner SHA-256: `b6ab99c7246e5a614087eb7bffe1e17c2bac7c0c2f1038670942dc2dea67dcd0` (107,755,150 bytes; x64 NSIS target, unsigned).
- [ ] Physical Android/Windows acceptance, all 731 controls, Owner UAT and cross-device sync — NOT TESTED.
- [ ] Real Owner transaction and persisted stock ledger/payable/report reconciliation — NOT TESTED.
- [ ] Original Android release keystore, Windows Authenticode, FCM closed-app config, Owner backup/restore approval, provider credentials and deployment approval — BLOCKED / NOT CONFIGURED.

Release status: TEST CANDIDATES ONLY — NOT PRODUCTION READY. Never install the debug APK over the existing Owner app. Keep PR #129 draft/unmerged. Next source unit is UNIT-017; Unit015/016 live Owner acceptance remains open.


---

# HISTORICAL RECORDS (preserved below; newer checkpoint above takes precedence)

# Latest verified checkpoint — UNIT-015 source/build candidate (1 January 2027)

- [x] UNIT-015 multi-line Purchase implementation source and regression committed (source commits 2b222685189d5223293cf682e01e867aefdb5bb6 and 1753ee626c3f68900507e5b492915a363453c758).
- [x] Installer workflow #1732 / run 53147023774 succeeded: Android, Windows, Edge Function type-check and release-package jobs.
- [x] Public website workflow #786 / run 53147023763 succeeded; checks were read-only and did not deploy.
- [x] Local AI workflow #415 / run 53147023754 succeeded using disposable PostgreSQL.
- [x] Six-line ₹2,320 purchase model, integer-paise totals, one movement per line, retry/rollback guards and legacy compatibility regression passed.
- [x] Functional inventory reconciled to 716 controls. All 716 Status and Android-result fields are NOT TESTED; Windows has 711 NOT TESTED and 5 Android-only N/A; 0 controls physically accepted.
- [x] APK candidate 2.22.20 / com.washdesk.carwash.v53 / versionCode 22220; SHA-256 9d20545bcb423c72868de464ad4d1247df2d582f3e6e66f32767fe7533b90180; debug-signed.
- [x] Windows x64 NSIS installer SHA-256 b37d6157c9861c1f427ec14d9cb8d7ae58050e3e830e856798f488505219f752; unsigned.
- [ ] Actual Owner-authorized multi-line purchase save, persisted stock movement query and cross-device reconciliation — NOT TESTED.
- [ ] Physical Android install/touch/navigation and physical Windows install/upgrade/data preservation — NOT TESTED.
- [ ] Original APK signing compatibility, Windows publisher signature and Android closed-app FCM — BLOCKED.
- [ ] Production backup/restore, staging approval, production migrations/deployment and Owner UAT — NOT DONE / BLOCKED.

Release decision remains NOT RELEASE READY. Artifacts are development candidates; do not replace the production Owner installation with the debug APK. Keep PR #129 draft and unmerged. Next development unit is UNIT-016; UNIT-015 runtime acceptance stays open.


---

# HISTORICAL RECORDS (retained below; newer resume override above takes precedence)

# PRIME AUTO CARE — Release Acceptance Checklist

## Latest checkpoint update — UNIT-014 source/build evidence (1 January 2027)

- [x] UNIT-014 embedded purchase model and source guards committed on PR #129 at `3ee2d092a3838089f1086f79f7afe13b3db2f60e`.
- [x] Exact-head Installer #53144807968, Website #53144807942 and Local AI #53144808023 all succeeded.
- [x] Android debug APK artifact downloaded and SHA-256 verified: 57,867,571 bytes; `fd7c5eaf99e8a6be8cb06d2c5abadc3c35c8c235bfef3718578bd410e0874352`.
- [x] Windows x64 NSIS EXE downloaded and SHA-256 verified: 107,751,873 bytes; `6f63e7ed01d0b2a7fddb743c6419bf3f1e56abc2714de30220f94cf864b0f65a`. Split reconstruction matched byte-for-byte.
- [x] APK package string `com.washdesk.carwash.v53`; CI package/version/WhatsApp verification passed.
- [ ] APK production keystore compatibility — NOT VERIFIED; debug build only.
- [ ] EXE Authenticode signature — BLOCKED; installer is unsigned.
- [ ] Unit 014 multi-line purchase model complete; its creation/edit/payment UI is not yet enabled. UNIT-015 is next.
- [ ] 697-control physical Android/Windows acceptance — NOT TESTED; zero controls are physically accepted by this evidence.
- [ ] Physical install/update/data-preservation tests, live booking sync/notifications, full financial reconciliation and Owner UAT — PENDING.
- [ ] Production migration/deployment/website promotion — NOT PERFORMED; requires separate Owner approval and backup/restore/security gates.

**Release decision remains NOT RELEASE READY.** These are development/test candidates, not production releases. Do not change historical inventory rows or unrelated checklist statuses to PASS.

**Project:** PAC-PR129-20261229 · **PR:** #129 only · **Branch:** work/pac-complete-implementation-20261227  
**Decision:** NOT RELEASE READY — P0 interactions are not repaired or functionally verified.

Status: PASS = tested end-to-end; FAIL = tested and failed; BLOCKED = external prerequisite; NOT TESTED = no execution evidence.

## App-wide interactions — P0
- [x] Source-control inventory created; all entries start NOT TESTED.
- [ ] Side navigation and Android dock open matching content.
- [ ] Every button/card/tab/dropdown/search/filter/link has a tested action.
- [ ] Add/Save/Edit/Update/Delete/Cancel/Confirm/Restore pass.
- [ ] No unintended form submit or duplicate action.
- [ ] Sync/async errors are visible and recoverable input is preserved.
- [ ] No overlay/hit-testing/modal layer blocks controls.
- [ ] No dead/fake action appears enabled.

## Bookings — P0
- [ ] Side menu and dock open Bookings.
- [ ] Loading Today, Waiting Confirmation/Pending, Confirmed, Active, Completed, Declined/Rejected and Cancelled views pass.
- [ ] Real website booking persists once and appears in APK and EXE.
- [ ] Accept/Decline/Cancel/Complete persist and refresh dependent views.
- [ ] Foreground/background/locked-screen push and booking deep-link are verified.
- [ ] Offline/reconnect, duplicate-event and permission cases pass.

## Finance and parity
- [ ] Invoice save/edit/search, customer/vehicle link and INR paise calculations pass.
- [ ] Partial/full payments, collect-later, reversal/refund and cancellation reconcile.
- [ ] Inventory/purchase/expense/cash-out edits and reversals preserve ledgers.
- [ ] Staff attendance/payroll/targeted messaging pass.
- [ ] CRM uses real Supabase RLS/Realtime; no mock data.
- [ ] AI messaging remains disabled until credentials, consent and approval.
- [ ] PDFs/Excel produce correct files and totals.
- [ ] Windows matches APK workflows and preserves local data.

## Release safety
- [ ] Owner backup checksum and isolated restore rehearsal verified.
- [ ] Additive migrations tested in active staging before production approval.
- [ ] Production migrations only with explicit approval.
- [ ] Android signing compatibility verified; do not uninstall Owner's existing app to test a debug APK.
- [ ] Windows x64 upgrade/data preservation and Authenticode status recorded.
- [ ] APK and EXE built from identical PR source SHA/version; checksums recorded.
- [ ] Physical platform tests and Owner UAT recorded.
- [ ] Website state explicitly stated; no unrelated production promotion.
- [ ] PR remains unmerged until acceptance and Owner approval.

## Baseline
- PR head at batch start: df51dc6e126a99066fde635c264a473a216941a8
- App version: 2.22.20
- Installer CI: PASS — https://github.com/zaid404sec/zaid404sec/actions/runs/52559142867
- Public website checks: PASS — https://github.com/zaid404sec/zaid404sec/actions/runs/52559142871 (no deployment promotion)
- Actual runtime controls: NOT TESTED


## BATCH-002 evidence update

- [x] Source-level navigation regression executes the extracted actual delegated click, `setPage()` and `render()` source.
- [x] The test verifies page state, rendered page identity, title and active Booking navigation entry.
- [x] Android CI job succeeded on `6850d83bfb3c19152561dd236f0ce5415e8d529b`.
- [x] Windows installer CI job succeeded on the same source SHA.
- [ ] Physical Android WebView tap and content rendering remain NOT TESTED.
- [ ] Physical Windows install/interaction remains NOT TESTED.
- [ ] BATCH-003: guard the narrow repeated Staff Attendance Messaging settings submit listener; this is not considered the application-wide root cause.


## Corrected interaction diagnosis

- The central app click dispatcher and persistent shell navigation/modal handlers are registered once at startup; they are not registered from the per-render wirePage() function.
- wirePage() does register a document-level submit listener for Staff Attendance Messaging settings on each render. This narrow duplication issue is tracked in BATCH-003 and does not explain the reported 98% application-wide failure.
- The screen-recorded Booking title / Business Overview body mismatch remains P0 and requires physical Android verification against a known candidate source SHA.


## BATCH-003 — shared interaction repair evidence

- [x] Removed duplicate per-render `data-nav` listener; central delegated click dispatcher is the single navigation owner.
- [x] Added implicit-submit prevention for form-contained buttons already handled by delegated data-attribute actions.
- [x] Added actual-source regression assertions for one render per navigation click, default-submit prevention and absence of duplicate per-render nav listeners.
- [x] GitHub Android app validation step completed successfully in run #1435.
- [x] Booking Edge Function type-check and read-only availability smoke test passed in run #1435.
- [x] Public website checks run #489 passed without deployment.
- [ ] Final Android APK job result and artifact verification — pending run #1435.
- [ ] Final Windows NSIS installer job result and artifact verification — pending run #1435.
- [ ] Full 639-control behavior verification — NOT TESTED.
- [ ] Physical Android touch/navigation and WebView verification — NOT TESTED.
- [ ] Physical Windows installation and interaction verification — NOT TESTED.
- [ ] Booking persistence, Accept/Decline backend behavior and notification delivery — NOT TESTED / BLOCKED as applicable.
- [ ] Financial reconciliation, destructive-action safeguards and platform parity — NOT TESTED.
- [ ] Owner UAT — PENDING.

**Root-cause boundary:** duplicate navigation ownership and implicit form-submit collisions are confirmed defects and are fixed in source. They do not yet establish the cause of all reported failures. Do not mark the application-wide interaction requirement PASS until the inventory is exercised and evidence is recorded.


## BATCH-004 — P0 Booking and form hardening evidence

- [x] Added a View details action to every rendered booking row and row-body opening for that record.
- [x] Added distinct Today / Waiting confirmation / Confirmed / Active filter cards.
- [x] Confirmed count and filter semantics now match; Active includes confirmed + rescheduled in both client and booking API query.
- [x] Queued filter refresh while a previous booking fetch is in progress; latest filters run after the first request completes.
- [x] Owner action label is Decline; persisted server status remains `rejected` for historical compatibility.
- [x] Actual-source Booking regression exercises details, filters, Accept/Decline client handler, decline reason, API atomic status RPC/permission path and in-flight refresh.
- [x] Explicit `type="submit"` set on all 18 form-contained Save/Record buttons previously relying on HTML default behaviour.
- [x] Regression checks all form-contained buttons declare explicit type.
- [x] Source inventory expanded to 641 declarations (286 BUTTON, 36 FORM, 244 INPUT, 60 SELECT, 15 TEXTAREA); both new Booking detail controls are present and remain NOT TESTED.
- [x] Static source mapping audit: all 56 literal `data-action` tokens have a dispatcher branch. This is handler mapping, not functional PASS.
- [x] Latest-head Android app validation passed in CI run #1459.
- [x] Booking Edge Function type-check and read-only availability smoke test passed in CI run #1459.
- [ ] Android APK packaging / artifact inspection — pending run #1459.
- [ ] Windows NSIS installer / artifact inspection — pending run #1459.
- [ ] Full 641-control end-to-end verification — NOT TESTED; all inventory status cells remain NOT TESTED.
- [ ] Physical Android bottom/side navigation and control touch tests — NOT TESTED.
- [ ] Physical Windows installation and control tests — NOT TESTED.
- [ ] Real website booking -> backend -> APK/EXE visibility and Accept/Decline persistence — NOT TESTED.
- [ ] Background/locked/closed-app booking notifications and tap deep-link — BLOCKED / NOT TESTED. Firebase Android config was absent in CI; production read-only snapshot showed zero active push tokens and zero active booking devices.
- [ ] Financial data reconciliation across actual production-like test records — NOT TESTED.
- [ ] Owner UAT — PENDING.

**CI run:** https://github.com/zaid404sec/zaid404sec/actions/runs/52590294045  
**Website check:** https://github.com/zaid404sec/zaid404sec/actions/runs/52590294057 (checks only; no production promotion).

**Release decision:** NOT RELEASE READY. The app-wide controls and critical booking requirements have not been physically accepted. A successful source validation or package build does not satisfy this gate.


## BATCH-004 final build evidence — CI run #1459

- [x] Android APK built from PR source SHA `b6abfcb2fb38a2cbc630a9332e2f044be9f9f27d`.
- [x] Compiled APK manifest verified: package `com.washdesk.carwash.v53`, version `2.22.20`, versionCode `22220`.
- [x] APK upload artifact retrieved and independently hashed: 57,845,643 bytes; SHA-256 `050fcf56e2cb36d78745f4c24cd0068a628f4e32cbc1dcad8f289a7d693e1755`.
- [x] Android WhatsApp Business plugin registration verified in compiled DEX by the CI verification step.
- [x] Windows x64 NSIS installer built from the same PR source SHA/version.
- [x] Windows installer artifact retrieved and format-checked as a Nullsoft/NSIS installer: 107,740,359 bytes; SHA-256 `84827830db6811186f52fe8ac89de5da8588027bb1a3c5da2ae8e6d04712778e`.
- [x] Backend Edge Function type-check and read-only booking availability smoke test passed.
- [x] Full source/handover/release package job passed.
- [x] Both candidate binaries extracted from CI artifacts and checksums verified locally.
- [ ] Android production signing compatibility — BLOCKED; this APK is debug-signed and production keystore secrets are absent.
- [ ] Windows publisher signature — BLOCKED; installer has no Authenticode certificate table and is unsigned.
- [ ] Physical Android install, touch/navigation, background/locked notification and update tests — NOT TESTED.
- [ ] Physical Windows install, interaction, upgrade/data preservation and uninstall tests — NOT TESTED.
- [ ] Real booking persistence, cross-device synchronization and Accept/Decline database updates — NOT TESTED.
- [ ] Full 641-control Android/Windows acceptance — NOT TESTED (0 / 641 physically accepted).
- [ ] Financial ledger reconciliation and Owner UAT — NOT TESTED / PENDING.

**Candidate artifact files (not production releases):**
- `Prime-Auto-Care-2.22.20-debug-test.apk`
- `Prime-Auto-Care-Setup-2.22.20-x64.exe`
- `PAC-PR129-BATCH004-Artifact-Manifest.json`

**CI:** https://github.com/zaid404sec/zaid404sec/actions/runs/52590294045  
**Release decision remains:** NOT RELEASE READY until physical Android/Windows acceptance, booking persistence, background alerts, signing compatibility, financial reconciliation and Owner UAT gates are satisfied.


## BATCH-005 — financial action verification gate (in progress)

- [x] Added actual-source expense void regression coverage using isolated fixtures.
- [x] In workflow #1476, the expense void handler test passed: required reason, duplicate attempt, Salary/Staff Advance guard, save-failure restoration and active-total exclusion.
- [ ] Complete purchase cancellation, stock reversal, inventory archive/restore and financial-action regression suite on current PR HEAD `9a0f8d0b96c1527f541ee065de987a465147dfa9`.
- [ ] Latest-head Android validation and APK build.
- [ ] Latest-head Windows validation and NSIS installer build.
- [ ] Physical Android/Windows control tests and data-preservation tests.
- [ ] Real booking persistence and remote background push acceptance.
- [ ] Financial ledger reconciliation against isolated staging records.
- [ ] Owner UAT, release signing, and approved release process.

**CI note:** run #1476 (`946f2c74...`) failed Android validation because the test expected an incomplete purchase-cancellation success message. The assertion is corrected in current PR HEAD `9a0f8d0b96c1527f541ee065de987a465147dfa9`; a new completed workflow is required. Do not reuse the BATCH-004 binaries as current-head builds.

**Release decision remains NOT RELEASE READY.** All 645 controls remain NOT TESTED for platform-level acceptance; 0 / 645 physically accepted. APK signing compatibility, Windows Authenticode, FCM credentials/device registration, actual booking sync, and Owner UAT remain blockers.


## BATCH-005 — current-head candidate verification (completed source/CI scope only)

**Source commit:** `6fbeafba74d8f3563ba969086c9429907932c8b4`  
**CI run #1479:** https://github.com/zaid404sec/zaid404sec/actions/runs/52679287565 — SUCCESS

- [x] Full `npm run validate` on the current application source commit.
- [x] Android APK job and compiled application ID/version verification.
- [x] Windows x64 NSIS installer build.
- [x] Booking Edge Function type-check and read-only public booking configuration/availability smoke.
- [x] Source/handover/full release-package CI job.
- [x] Financial action source regression suite: expense void, invoice cancellation, ordinary receipt reversal, supplier purchase cancellation and inventory archive/restore handlers passed using isolated fixtures.
- [ ] 645-control end-to-end audit: still NOT TESTED; 0 / 645 physically accepted.
- [ ] Physical Android install, tap/hit-testing, all controls, booking lifecycle and notifications.
- [ ] Real booking created through the website and persisted once, then shown in APK/EXE.
- [ ] Booking Accept/Decline persistence on physical clients.
- [ ] FCM remote background/locked/closed-app push and notification deep-link. FCM configuration was absent in CI; only local notification support can be packaged.
- [ ] Physical Windows install/upgrade, app interactions, notifications and local-data preservation.
- [ ] Live/isolated staging financial-ledger reconciliation and Owner UAT.
- [ ] Original Android release-signing compatibility and Windows Authenticode signing.

### BATCH-005 candidate artifacts

| Candidate | Version / package | Bytes | SHA-256 | Signing |
|---|---|---:|---|---|
| `Prime-Auto-Care-2.22.20-debug-test.apk` | 2.22.20 / `com.washdesk.carwash.v53` / code 22220 | 57,846,907 | `294753516ff02dce4f452a45a3f4c09cf9b62dba3eabadba911c3545e7411c13` | Debug-signed |
| `Prime-Auto-Care-Setup-2.22.20-x64.exe` | 2.22.20 / Windows x64 NSIS | 107,741,324 | `e1ed011f585e52e48f21b3eb9e52c654e869fdaaf5ed592772ccf2dacc61449b` | Unsigned |

GitHub artifacts: [Android APK](https://github.com/zaid404sec/zaid404sec/actions/runs/52679287565/artifacts/18209964728) · [Windows installer](https://github.com/zaid404sec/zaid404sec/actions/runs/52679287565/artifacts/18211062971).

**Release decision: NOT RELEASE READY.** These are current-source test candidates, not safe in-place production updates. The Android build log says release signing secrets are absent and `assembleDebug` is used. The Windows build log explicitly says no code-signing certificate is configured.



## UNIT-013+ — additional acceptance gates
- [ ] Customer vehicle Edit preserves stable ID, validates normalized plate uniqueness and records audit history.
- [ ] Remove archives sold/mistaken vehicle with reason/actor/time; linked history is retained.
- [ ] Restore is duplicate-safe and syncs without stale-device resurrection.
- [ ] Permanent vehicle delete is Owner-only, blocked by any protected invoice/payment/booking/job/service/audit dependency and shows exact references.
- [ ] One purchase header supports multiple item/service/ledger lines; six-line ₹2,320 fixture reconciles.
- [ ] Missing item/unit can be created inside purchase without losing any draft data.
- [ ] Purchase header, lines, stock, supplier balance and reports are atomic and reconcile.

## UNIT-013 source implementation and automated evidence — 1 January 2027

- Source and focused regression implementation commit: `2d26d636360b276368abb17901453a00fc7866cd`.
- [x] Customer Vehicle Edit / Archive / Restore source path, stable IDs, audit reason/history, online Owner cloud sync and archive-preserving history implemented.
- [x] Archive-plate uniqueness migration is additive, fail-closed and tested only in a disposable PostgreSQL database.
- [x] Active vehicle selectors / booking matching / loyalty paths exclude archived records; stable ID scopes new invoice loyalty.
- [x] Exact-head Installer #1712, Website #766 and Local AI/PostgreSQL #391 passed.
- [ ] Android/Windows physical Owner UAT and cross-device conflict/retry test — NOT TESTED.
- [ ] Production archive migration — BLOCKED pending complete verified Owner backup, isolated restore, security/RLS review and explicit Owner approval.
- [ ] Android production signing key / Windows Authenticode certificate — BLOCKED; APK debug-signed and EXE unsigned.
- Control inventory now 697 rows; all remain NOT TESTED for physical acceptance; zero physically accepted.

**Release decision remains NOT RELEASE READY.** Source/CI completion for UNIT-013 does not complete the global P0 audit or override production, signing, data-safety or Owner acceptance gates. Do not change unrelated checklist boxes to PASS.

---

## UNIT-017 release evidence checkpoint — 1 January 2027

- [x] UNIT-017 source implementation committed at `d77dc4ebf5094f710c5eaef40f13104bbabf3b48`.
- [x] Full `npm run validate` passed in [Actions #53167542709](https://github.com/zaid404sec/zaid404sec/actions/runs/53167542709).
- [x] Temporary transfer workflow and payload removed from committed branch.
- [ ] APK/EXE rebuilt, extracted and hash-verified from UNIT-017 source — NOT YET VERIFIED.
- [ ] Android and Windows installation / full control acceptance — NOT TESTED; 751 Android / 746 Windows controls NOT TESTED, 5 Windows N/A; 0 accepted.
- [ ] Supplier/customer payment production migrations and transactions — BLOCKED pending Owner backup SHA/row counts, isolated restore rehearsal, RLS/security review and explicit approval.
- [ ] Android production key / Windows Authenticode — BLOCKED.
- [ ] Firebase/provider credentials, Owner PDF samples and production website deployment approval — NOT CONFIGURED / NOT VERIFIED.
- PR remains Open / Draft / Unmerged. No production write, deployment promotion or merge.
- Next: UNIT-018 later invoice receipt regression with disposable PostgreSQL.

---

## UNIT-018 release evidence

- [x] Exact ₹1,000 later-payment scenario on disposable PostgreSQL: ₹400 + ₹300, reverse ₹300, paid ₹400 / due ₹600, idempotent retries and reversed-payment exclusion from cash/UPI totals. Run #53168661640 PASS.
- [x] Separate full settlement: ₹400 + ₹600 = paid ₹1,000 / due zero; cash/bank totals match. Run #53168661640 PASS.
- [x] Owner RLS, existing FIFO/manual allocation and reversal tests pass; PR event run #53168666625 PASS.
- [x] Full app source validation step passes; public read-only booking checks #53168666615 PASS.
- [ ] Android APK and Windows EXE from source/test commit e63f6c7 must be built, extracted and hashes verified; installer run #53168666602 was still in progress at this checkpoint.
- [ ] Physical platform acceptance, production migration, real account transactions, production signing and Owner approval remain pending.

---

## UNIT-019 release/build checkpoint

- [x] Combined ₹2,650 / ₹2,000 FIFO and manual allocation acceptance on disposable PostgreSQL (push #53169710910 and PR #53169715214 PASS).
- [x] Public website / booking read-only smoke test #53169715210 PASS.
- [x] Installer #53169715227 SUCCESS. APK: 2.22.20, package com.washdesk.carwash.v53, debug variant, SHA-256 1d3324439a1cfc83321686f8a894e017d9107d9e66ec4208fe51b23ccbd013f6. Windows x64 NSIS setup SHA-256 d10bd548c839e85e94b0194def43e4f363bb7a1d9dc6247a7d19fa31bba0283a. Full release ZIP SHA-256 c268cf6db3370569529cd16b96116b90eb8eef97116199f8b801a40858f5ea16.
- [ ] Android production signing certificate; Windows Authenticode; physical install/UAT; Owner signoff; production deployment/data write remain pending.
- [ ] Next source change will supersede these binaries; final package must come from final exact commit.


---

## UNIT-020 / UNIT-021 / UNIT-022A — 2 January 2027

- [x] UNIT-020 source and regression; covered by full validation in installer #53190456470.
- [x] UNIT-021 attendance draft source/regression; real WhatsApp send remains NOT TESTED.
- [x] UNIT-022A Staff Advance issue metadata and regression.
- [x] Installer #53190456470, website #53190456492 and Local AI/PostgreSQL #53190456473 succeeded on `5bc4701…`; #53246449216 Local AI validation succeeded on exact current head `a7f08fc0ee1ecc2cf318afbef822b8cc3e309fa9`.
- [x] Inventory reconciled to 769 unique rows; Android 769 NOT TESTED; Windows 764 NOT TESTED + 5 Android-only N/A; physical acceptance 0.
- [ ] UNIT-022B Staff Advance lifecycle/reversal/register/month reconciliation — NEXT.
- [ ] Public GSC root token HTTP 200 exact-body check, Vercel preview and Owner-approved production promotion.
- [ ] Production signing, physical Android/Windows UAT, full backup/restore/security approvals, migrations, FCM closed-app test and Owner signoff remain pending.

**Release decision: NOT RELEASE READY.** Production remains unchanged; PR #129 stays Draft / Unmerged.


---

## UNIT-022B-01 development candidate build evidence — 2 January 2027

- [x] Net adjustment/reversal calculation foundation and payroll period-end allocation source regressions passed Android `npm run validate` at `5b6dc9072e34d97353985a558253c87d3b3bbc77`.
- [x] Installer #53253088611 passed all jobs; public website #53253088616 and Local AI/PostgreSQL #53253088609 passed.
- [x] Debug APK built: inner SHA-256 `84b014238529bb3def5e1da4438163d794f15cb6d4e910fd3c54cd9c4d905089`; application id `com.washdesk.carwash.v53`, version 2.22.20.
- [x] Windows EXE built: SHA-256 `694c00549f877b61bd6e30278ed204bd448d8d54d9b706ab9ba80b9b7e50e8c9`; unsigned because no code-signing certificate configured.
- [ ] Reversal UI, cash refund ledger, posted-advance delete guard and daily/monthly/PDF/Excel reports remain to be implemented in UNIT-022B.
- [ ] Physical Android/Windows UAT, original Android production signing key, Windows Authenticode, backup/restore/security approvals and Owner release approval remain pending.

**Release decision: NOT RELEASE READY.** These are debug/unsigned development candidates only.


---

## UNIT-022B-02 development candidate — 2 January 2027
- [x] Append-only Staff Advance reversal form/history and immutable issue records; source regression and full npm run validate pass.
- [x] Active control inventory updated to 780 unique rows; Android 780 NOT TESTED; Windows 775 NOT TESTED + 5 Android-only N/A; zero physical acceptance.
- [x] Installer #53255045040, website #53255045060 and Local AI/PostgreSQL #53255045058 succeeded on tested PR head 4afe731e182175add4800586f5eaf6be92aa58cd.
- [x] Debug-signed APK and unsigned Windows EXE built; source/handover/full-release ZIPs assembled. Exact hashes are in AI_HANDOVER/PR129_UNIT_022B_02_FINISH_CHECKPOINT_2027-01-02.md.
- [ ] Daily/monthly cash-flow, staff/payroll register and PDF/Excel reversal/refund reconciliation remains UNIT-022B-03.
- [ ] Physical Android/Windows UAT, original Android signing key, Authenticode publisher cert and Owner release approval remain pending.

**Release status: NOT READY FOR PRODUCTION.**
