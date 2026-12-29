# PRIME AUTO CARE — Release Acceptance Checklist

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
