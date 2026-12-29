# Functional Audit — Known Issues and Root-Cause Register

**Project:** PAC-PR129-20261229 · **Batch:** BATCH-001 · **Baseline:** df51dc6e126a99066fde635c264a473a216941a8

| ID | Priority | Finding | Evidence | Status | Next action |
|---|---|---|---|---|---|
| PAC-INT-001 | P0 | Owner reports approximately 98% of APK buttons do not work; estimate not independently measured. | Owner report and screen recording. | OPEN | Reproduce on Android and record installed version/package. |
| PAC-INT-002 | P0 | Current navigation regression does not execute real click events; it checks source strings and mocked render output. | pac-navigation-render-regression.mjs. | TEST-COVERAGE GAP CONFIRMED | Add DOM-level tests around actual navigation and dispatcher. |
| PAC-INT-003 | P0 | No single shared event-dispatch, overlay or state-management root cause has been proven. | setPage → render, central document click dispatcher, separate CRM delegation, direct listeners and form submits exist. | OPEN | Instrument click delivery, render outcome, async failures and overlays; reproduce before patching. |
| PAC-INT-004 | P1 | Many button declarations omit an explicit type; some may intentionally submit while others may submit a parent form unintentionally. | Source inventory. | NEEDS CLASSIFICATION | Inspect form ancestry/intent; set explicit type with tests. |
| PAC-INT-005 | P1 | Dynamically generated controls are not fully covered by literal action scans. | Interpolated action attributes and Android dock creation in pac-platform.js. | OPEN | Exercise generated controls and extend runtime tests. |
| PAC-INT-006 | P0 | Booking-highlight / Business-Overview mismatch has not been reproduced on a physical Android device against current PR source. | Existing renderer test uses mocked renderers. | OPEN | Tap side menu and dock; compare app dataset.page, title, active nav and heading. |
| PAC-INT-007 | P1 | Static action-name coverage cannot prove Supabase persistence, external launches, async success or financial reconciliation. | Existing navigation regression is source-level only. | TEST-COVERAGE GAP CONFIRMED | Add behavioral and persist/reload tests per workflow. |


| PAC-INT-008 | P0 | App-shell event handlers are registered repeatedly from the per-render page wiring function. | Source-level call graph shows render() invokes wirePage() each time; wirePage() re-registers document/window/static shell event listeners. | CONFIRMED SOURCE DEFECT | BATCH-003: move persistent listeners to one-time initializer and test exact registration counts. |
| PAC-INT-009 | P0 | The supplied screen recording shows the Bookings header and dock item active while the content below remains Business overview. | User-provided 8.84-second Android recording; inspected 3.5s and 6.5s frames. | REPRODUCED IN RECORDING — SOURCE DEVICE BUILD UNKNOWN | After listener repair, add runtime diagnostics for requested page vs #app.dataset.page and verify on the Owner's installed APK/device. |
