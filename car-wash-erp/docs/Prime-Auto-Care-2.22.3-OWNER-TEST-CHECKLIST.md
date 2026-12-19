# Prime Auto Care 2.22.3 — Owner Acceptance Checklist

**Candidate only. Keep the current production app and data.**

## Android phone
- [ ] Download the 2.22.3 APK from the specific successful GitHub Actions run.
- [ ] Check package ID is `com.washdesk.carwash.v53`.
- [ ] Compare signing certificate with the installed production app before considering an update.
- [ ] Keep the older app installed while testing; v53 is a side-by-side install.
- [ ] Sign in using the existing registered Owner account; do not create a new workspace or reset credentials.
- [ ] Verify customer, vehicle, booking, invoice, payment, staff, payroll, inventory and expense records.
- [ ] Create and verify a fresh business backup before retiring any older installation.
- [ ] Test camera/plate OCR and confirm that staff can edit the detected plate before saving.
- [ ] Create an invoice, partial payment and outstanding balance; visually inspect invoice and outstanding PDFs.
- [ ] Verify that WhatsApp receives the correct PDF and caption; manually review and press Send.
- [ ] Verify notification behavior with the app foregrounded, backgrounded and closed. Record any missing Firebase configuration as BLOCKED.

## Windows laptop
- [ ] Install the generated NSIS x64 EXE without removing the previous working app until acceptance.
- [ ] Sign in as the existing Owner and confirm the complete dashboard is available.
- [ ] Verify staff/member access remains restricted to its allowed booking functions.
- [ ] Test billing, PDF save/share, printer/file dialogs, reports and cloud synchronization.
- [ ] Confirm application data survives close/reopen and a normal update/uninstall test in a safe test environment.

## Public website and booking
- [ ] Test mobile and desktop website layouts.
- [ ] Test 3D controls, reduced-motion behavior and static fallback.
- [ ] Submit a controlled test booking and verify pending/confirmed state.
- [ ] Test duplicate submission protection, slot capacity, cancellation and rescheduling.
- [ ] Confirm the owner notification route; do not infer delivery from an on-screen success message.
- [ ] Do not treat a preview deployment as production.

## Production data and release
- [ ] Verify Supabase RLS and workspace isolation.
- [ ] Reconcile all repository migrations with the live database migration ledger before any schema change.
- [ ] Complete a backup restore rehearsal without touching production records.
- [ ] Record device, OS, app version, commit, expected result, actual result and evidence for every test.
- [ ] Record SHA-256 values for the APK, EXE and source ZIP.

**Release decision:** PASS only when all critical checks have evidence. Mark unresolved credentials, physical-device requirements or provider configuration as BLOCKED. Do not uninstall the old application or accept the candidate as production-ready while any critical item is blocked.
