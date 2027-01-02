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
