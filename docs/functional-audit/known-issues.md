# Functional Audit — Known Issues and Root-Cause Register

**Project:** PAC-PR129-20261229 · **Batch:** BATCH-001 · **Baseline:** df51dc6e126a99066fde635c264a473a216941a8

| ID | Priority | Finding | Evidence | Status | Next action |
|---|---|---|---|---|---|
| PAC-INT-001 | P0 | Owner reports approximately 98% of APK buttons do not work; estimate not independently measured. | Owner report and screen recording. | OPEN | Reproduce on Android and record installed version/package. |
| PAC-INT-002 | P0 | Current navigation regression does not execute real click events; it checks source strings and mocked render output. | pac-navigation-render-regression.mjs. | TEST-COVERAGE GAP CONFIRMED | Add DOM-level tests around actual navigation and dispatcher. |
| PAC-INT-003 | P0 | No single shared event-dispatch, overlay or state-management root cause has been proven. | Main document click dispatcher and persistent app-shell listeners are installed once at startup; page-specific controls are bound after each render. | OPEN | Compare runtime requested page, rendered page identity, visible heading, click target and handler result on the target APK. |
| PAC-INT-004 | P1 | Many button declarations omit an explicit type; some may intentionally submit while others may submit a parent form unintentionally. | Source inventory. | NEEDS CLASSIFICATION | Inspect form ancestry/intent; set explicit type with tests. |
| PAC-INT-005 | P1 | Dynamically generated controls are not fully covered by literal action scans. | Interpolated action attributes and Android dock creation in pac-platform.js. | OPEN | Exercise generated controls and extend runtime tests. |
| PAC-INT-006 | P0 | Booking-highlight / Business-Overview mismatch has not been reproduced on a physical Android device against current PR source. | Existing renderer test uses mocked renderers. | OPEN | Tap side menu and dock; compare app dataset.page, title, active nav and heading. |
| PAC-INT-007 | P1 | Static action-name coverage cannot prove Supabase persistence, external launches, async success or financial reconciliation. | Existing navigation regression is source-level only. | TEST-COVERAGE GAP CONFIRMED | Add behavioral and persist/reload tests per workflow. |


| PAC-INT-008 | P1 | The Staff Attendance Messaging settings submit listener is attached to document each time wirePage() runs. | Exact source occurrence in wirePage(): document.addEventListener('submit', ... staff-attendance-messaging-settings ...). wirePage() runs after every render; the main click/nav/modal shell handlers are outside this function and are registered once. | CONFIRMED NARROW SOURCE DEFECT | BATCH-003: add a one-time registration guard and regression proving repeated wirePage calls do not duplicate this settings callback. |
| PAC-INT-009 | P0 | The supplied screen recording shows the Bookings header and dock item active while the content below remains Business Overview. | User-provided Android recording; inspected frames around 3.5s and 6.5s. The exact installed APK version/source SHA is not visible. | REPRODUCED IN RECORDING — CURRENT SOURCE DEVICE REPRODUCTION PENDING | Add a real-bookings-renderer regression and safe route/render diagnostics, then test the exact candidate APK on a physical Android device. |


| PAC-FIN-001 | P1 | Purchase-cancellation regression fixture omitted the application's `id()` dependency used for the compensating stock movement. | Run #1475 failed at `scope.db.purchases[0].cancelledAt`; test fixture now injects a deterministic ID in commit `946f2c74aa9aed9a1f8cb1e0ecac6c361f721699`. | CLOSED — regression PASS in CI #1479 on current source head. |
| PAC-FIN-002 | P1 | Purchase-cancellation regression expected a truncated success notification that did not match the real application handler's wording. | Run #1476 showed the actual handler message includes “Original purchase history was retained.”; expected text corrected in commit `9a0f8d0b96c1527f541ee065de987a465147dfa9`. | CLOSED — exact actual-handler message assertion PASS in CI #1479. |
| PAC-INT-010 | P0 | Full owner-reported Android button failure still has no proven application-wide root cause; previous navigation/form-submit defects are narrower. | Current source harness and inventory show 645 declarations; 0 platform-level control tests; runtime WebView hit-testing/overlay behavior not yet captured. | OPEN | Test the exact current APK on-device with click-target, route, render and JavaScript-error diagnostics. |


| PAC-FIN-003 | P1 | Payroll validator VM did not include the actual `activeExpenses()` helper now used by `staffSalaryPaid()`, causing a ReferenceError in test setup. | CI #1477 log: `ReferenceError: activeExpenses is not defined`; validator was corrected to extract actual `expenseIsVoided()` and `activeExpenses()` helper source. CI #1479 `npm run validate` passed. | CLOSED — SOURCE TEST PASS | Keep the helper source in the test context if payroll helper dependencies change. |
| PAC-REL-001 | P1 | Latest Android test candidate is debug-signed because Android release keystore secrets are absent. | CI #1479 Android log: release signing secrets blank; `assembleDebug` used; compiled package/version verified. | BLOCKED — OWNER SIGNING CONFIGURATION | Configure the original release keystore and passwords using protected repository secrets; verify certificate compatibility before update. |
| PAC-REL-002 | P1 | Latest Windows x64 installer is unsigned. | CI #1479 Windows log: no code-signing certificate configured; installer Authenticode certificate table absent. | BLOCKED — OWNER SIGNING CONFIGURATION | Configure a trusted publisher certificate through protected CI secrets and rebuild; do not label the current EXE signed. |
| PAC-NOTIFY-001 | P0 | Remote FCM is not configured for the current v53 APK, so closed-app push acceptance is blocked. | CI #1479 Android log: `FIREBASE_GOOGLE_SERVICES_JSON_BASE64` blank; workflow skipped Firebase config and warned that closed-app push cannot be tested. Last recorded read-only snapshot had zero active booking tokens/devices. | BLOCKED — CONFIGURATION + DEVICE TEST | Configure exact v53 Firebase Android config and secure server-side sender, enroll an authorized device, then test foreground/background/locked/closed-app and deep-link. |


| PAC-CUST-VEH-001 | P0 | Customer vehicle Edit/Archive/Restore source and isolated migration test are implemented, but real device UAT and production archive migration are not complete. | Source SHA `2d26d636360b276368abb17901453a00fc7866cd`; Installer #1712 / Website #766 / Local AI-PG #391 PASS; `PR129_UNIT_013_FINISH_CHECKPOINT_2027-01-01.md`. | SOURCE + CI PASS; PHYSICAL UAT NOT TESTED | Complete physical Android/Windows Owner test after signed build. Apply migration only after complete Owner backup, restore rehearsal, security review and explicit approval. |
| PAC-PUR-ML-001 | P0 | Purchase workflow creates one product per purchase record; multi-line supplier voucher is absent. | Source SHA `6e1e2aa6306264ca550c257df22816d3995c8acc`: purchase form has one product selector/quantity/unit/cost and saves one product-linked object. | OPEN — OWNER REQUIREMENT | After vehicle unit, implement backwards-compatible purchase header/line model, atomic multi-line save, in-context stock master creation and stock/supplier/report reconciliation. |

| PAC-CUST-VEH-002 | P0 | Vehicle archived-plate reuse is only supported by the pending forward migration; production validator still checks archived and active records together. | Read-only prod definition on 1 Jan 2027 is unchanged. Repository migration `20270101000100_pac_vehicle_archive_uniqueness.sql` passes disposable PostgreSQL CI #391 but was NOT deployed. | BLOCKED — OWNER RELEASE GATE | Complete verified Owner backup/restore/security/approval; then controlled production migration and cross-device restore/conflict UAT. |

---

## UNIT-017 — remaining release constraints

- UNIT-017 source is committed at `d77dc4ebf5094f710c5eaef40f13104bbabf3b48`; full `npm run validate` passed in [Actions #53167542709](https://github.com/zaid404sec/zaid404sec/actions/runs/53167542709). This verifies source and deterministic regressions only.
- No real Supplier Payment RPC, Customer Payment RPC, purchase stock posting or reversal was performed against production. Related migrations remain unapplied pending Owner backup, isolated restore and approval.
- Physical acceptance remains NOT TESTED (751 Android, 746 Windows + 5 platform-only N/A; 0 accepted). Current Unit017 APK/EXE still require build and artifact verification; do not relabel Unit016 2.22.20 packages as current.
- Android production signing and Windows Authenticode remain unavailable; Firebase/provider credentials and Owner PDF samples remain outstanding.

---

## UNIT-018 — completed automated acceptance / remaining gates

- The existing saved-invoice later payment path has now passed the exact ₹1,000 partial/reversal/retry/full-settlement test in disposable PostgreSQL (#53168661640 and PR #53168666625).
- This is not a real customer or production accounting transaction. Related migrations remain unapplied in production pending backup/restore and Owner approval.
- APK/EXE from the current UNIT-018 checkpoint e63f6c7 must be separately verified from Installer #53168666602; no binary should be presumed matching until artifact extraction and SHA-256 checks.
- Physical Android/Windows interactions remain NOT TESTED (751 Android; 746 Windows + five N/A; zero accepted). Production signing, Firebase/provider credentials and Owner UAT remain outstanding.
