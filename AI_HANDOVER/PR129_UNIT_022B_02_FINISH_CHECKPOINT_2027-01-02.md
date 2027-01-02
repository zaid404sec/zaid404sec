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
