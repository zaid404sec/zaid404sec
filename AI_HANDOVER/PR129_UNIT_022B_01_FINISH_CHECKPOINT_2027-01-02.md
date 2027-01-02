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
