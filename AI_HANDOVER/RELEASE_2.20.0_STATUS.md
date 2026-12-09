# Prime Auto Care / WashDesk 2.20.0 — Current Verified State

Verified 9 December 2026 (Asia/Kolkata).

## Release and CI
- Application release 2.20.0; Android package ID com.washdesk.carwash.v39.
- Repository https://github.com/zaid404sec/zaid404sec.
- Application release commit c1b6785ee229ccaba1ab2323f38ed5709730df37.
- PR #102 is merged: https://github.com/zaid404sec/zaid404sec/pull/102.
- Main-branch Actions run 48364109514 succeeded: https://github.com/zaid404sec/zaid404sec/actions/runs/48364109514.
- All four jobs passed: Android APK, Windows installer, Edge Function type-check, and source/handover/full-release packaging.
- CI APK is debug-signed. The production Android keystore was not supplied and is not in the release ZIP. Version 2.20.0 uses v39 for side-by-side installation. Keep older working apps installed until v39 signs into the existing Owner account, cloud data is verified and a fresh backup is made.

## Live payroll update — applied and read-back verified
Effective date: 1 December 2026. Stored in existing public.washdesk_sync.payload.staff[].salaryHistory in Supabase project jkjudmkqaebrgllemris (ap-northeast-2).

| Staff | Mode | Rate from 2026-12 | Previous base retained |
|---|---|---:|---:|
| Tushar | Monthly | INR 15,000/month | INR 14,000/month |
| Lalo | Monthly | INR 15,000/month | INR 14,000/month |
| Shiv | Daily | INR 350/day | INR 10,850 base field |

Two existing synced snapshots were updated in place. A final snapshot-kind verification confirmed that the Owner snapshot contains all three effective-dated terms. Tushar and Lalo existed in both snapshots; Shiv existed only in the Owner snapshot and was updated there. No extra Shiv staff row was created in the separate member snapshot. A post-write query verified all effective months, modes and amounts. Legacy salary fields were not changed; November 2026 continues using previous terms. No attendance, salary-payment expenses, advances, settlements or unrelated business data were modified.

The payroll resolver uses the latest salaryHistory row whose effectiveMonth is not later than the selected payroll month. Daily attendance rules: Present = 1.0 day; Half Day = 0.5; Absent/Unmarked = 0. CI validation tests that a December history entry preserves the November rate and that daily wages use attendance. For future changes, add a new effective-dated history row; do not overwrite the legacy salary field.

## Changes in 2.20.0
- Effective-dated monthly and daily payroll.
- Android WhatsApp Business-only routing (com.whatsapp.w4b). Owner sender identity +91 77779 70261; messages target the customer's saved number.
- Invoice PDF/TXT and outstanding PDF save to Downloads and open the customer's WhatsApp Business chat. Owner must attach files and press Send. Payment confirmations and CRM reminders are drafts, not silently sent.
- Consent-aware CRM service reminders with configurable interval (default 30 days).
- Graphite & Copper invoice PDF theme.
- Interactive vehicle/service planner in the website source and booking completion progress.
- Business email: primeautoconsult@gmail.com.

## Website deployment — production verified 9 December 2026
- Production Vercel project: `prime-auto-care` (`prj_TDEAylEd55OPJKN7oXgI7IoEFNAP`).
- Production deployment: `dpl_2pV8AGvEdqPKRqdvva1b6zGTMuFX`, READY, production target.
- The tested static pages came from application release commit `c1b6785ee229ccaba1ab2323f38ed5709730df37` and were uploaded directly because the existing Vercel project is not Git-linked.
- Production alias `prime-auto-care-sigma.vercel.app` was assigned to the 2.20.0 deployment.
- Post-promotion checks: homepage `https://prime-auto-care-sigma.vercel.app/` returned HTTP 200 and contained the vehicle/service wash planner; booking page `https://prime-auto-care-sigma.vercel.app/booking/` returned HTTP 200 and contained progress and URL-prefill logic.
- Future release note: repository pushes do not automatically publish these website files because Git integration is not connected. Repeat the reviewed static deployment flow or configure Git integration, then verify both public URLs after each website release.
## Notification and deployment limitations
- Production booking notification channel remains in_app. Closed-app Android push is not active/verified.
- FCM requires package v39 configuration, GitHub Actions secret FIREBASE_GOOGLE_SERVICES_JSON_BASE64, Supabase FIREBASE_SERVICE_ACCOUNT_JSON and FIREBASE_PROJECT_ID, and real-device tests.
- Unattended WhatsApp booking alerts require Meta API token/version, Phone Number ID, WABA ID, an approved template, pac_communication_settings, PAC_WORKER_SECRET and a scheduled communications worker/cron. Not configured.
- Automatic booking email requires a server-side mail credential and verified sender domain.
- CI success is not a physical Android/Windows test. The website portion of 2.20.0 was separately deployed and both public routes were verified; future pushes do not auto-deploy until Git integration is linked.

## Acceptance checklist
1. Keep previous app installed; install v39 side-by-side.
2. Sign into the existing Owner account; do not create a workspace or reset Supabase.
3. Confirm existing customers, vehicles, invoices, payments, stock, staff, attendance, advances and bookings appear; back up before retiring old app.
4. Compare November and December payroll; verify the three rates above and Shiv attendance.
5. Test WhatsApp Business draft to a consenting customer; manually attach PDF/TXT and send.
6. Test CRM opt-in reminder, Windows installer, website planner/booking flow and any configured closed-app alert path.

## Future AI update procedure
- Read this document, AI_HANDOVER/SAFE_CHANGE_RULES.md and AI_HANDOVER/PROJECT_INDEX.md; then inspect current main, package version, Capacitor app ID and latest successful Actions run.
- Make application changes on a feature branch and PR. Preserve all live business data. Never reset or reseed Supabase.
- Run app validator, Android, Windows, backend type-check and full release packaging. Distribute only artifacts from a successful run whose SHA matches the intended release commit.
- Deliver APK, EXE, source ZIP, complete handover, checksums and installation warnings. Keep old app installed until continuity is tested.
- SHA-256 is an integrity checksum, not a signing key. Never invent/replace the production keystore. Do not include passwords, pairing codes, Supabase privileged keys, tokens, provider secrets or keystore passwords in source or handover files.

## Source map
- car-wash-erp/index.html — app and payroll logic/UI.
- car-wash-erp/src/native-links.js — Android WhatsApp Business routing.
- car-wash-erp/website/index.html and website/booking/index.html — website sources.
- car-wash-erp/supabase/functions/booking-api/ — booking API.
- car-wash-erp/supabase/functions/communication-worker/ — communication queue worker.
- car-wash-erp/docs/FCM-BOOKING-PUSH-SETUP.md — push setup.
- .github/workflows/build-installers.yml — release CI.

This status supersedes older dated handover notes wherever details conflict. The latest GitHub main branch and latest successful workflow are authoritative.