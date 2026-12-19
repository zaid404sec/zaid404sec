# Prime Auto Care / WashDesk 2.22.3 — Release Status

**Status: Candidate / not production approved**  
**Date:** 19 December 2026  
**Source repository:** [zaid404sec/zaid404sec](https://github.com/zaid404sec/zaid404sec)  
**Working branch:** `work/prime-auto-care-2.22.3-release`

## Verified so far

- Source-validation CI passed on commit `3cecca73ea95321e8928322f6abdd4c39a78c507`.
- The successful run performed a lockfile-based `npm ci`, generated required brand assets, prepared desktop/PDF assets, ran the app validation suites, checked the public website and booking portal, and syntax-checked the 3D and native bridge files.
- The branch contains a committed npm lockfile with lockfile version 3 and a locked esbuild package.
- The Android candidate remains `com.washdesk.carwash.v53`, preserving the existing production package identity separately as the v52 baseline.

## Not yet proven

- No matching 2.22.3 APK and Windows EXE artifact has been produced by this source-validation run.
- Debug signing is not compatible by assumption with the installed production app. The production keystore and certificate need confirmation.
- FCM background delivery, official WhatsApp Cloud API delivery and customer message templates are not proven active.
- Real Android and Windows device tests remain required.
- The public site/booking production alias has not been promoted by this workflow.
- Full export/import, checksum verification, rollback and restore rehearsal remain release gates.
- Supplied blueprint evidence recorded 36 migrations in the live Supabase project, while the current candidate Git tree contains 33 migration files. Reconcile the full live ledger and schema before any migration is applied.

## Safety boundary

No production database reset, production migration, signing identity replacement, force-push, or production website promotion is authorized by this candidate workflow. Keep the existing application installed and preserve the current live workspace.

## Required next acceptance

1. Build and upload the Android APK and Windows installer from this branch.
2. Verify APK package ID, version, signing certificate and install behavior.
3. Install/test on the owner's real Android phone and Windows laptop.
4. Verify invoice and outstanding PDFs, attachment plus caption handoff, booking flow and notification states.
5. Reconcile Supabase schema/migrations and perform a non-destructive backup/restore rehearsal.
6. Confirm production website/booking behavior and publish only after owner acceptance.
7. Deliver artifact URLs, byte sizes, SHA-256 values, workflow URL, commit SHA and rollback instructions.
