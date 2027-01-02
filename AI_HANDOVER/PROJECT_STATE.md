# CURRENT CONTINUATION CHECKPOINT — 28 DECEMBER 2026

Current implementation is PR #129, branch `work/pac-complete-implementation-20261227`, application source SHA `e12b24321da455c7488546d0da9e24f6a5d3b39d`, candidate 2.22.9 and Android package `com.washdesk.carwash.v53`. Historical version snapshots below are not the current candidate.

- Workflow #1325 passed Android APK, Windows EXE installer, Edge Function type-check and source/handover/release packaging.
- Part 1 is PARTIAL: PAC 176 rows (4 existing YES / 172 NO); LEG 106 (2 YES / 104 NO); Owner-365 remains separate (4 YES / 361 NO). CI does not promote acceptance statuses.
- Source improvements: stable-ID service labels; distinct public booking labels; inactive-service guard; saved-invoice customer-linked atomic payment receipts with selected-invoice allocation and retry identifiers; dashboard receipt grouping; date/version/PDF validator corrections.
- Isolated transaction staging, service/customer migrations, cross-device financial reconciliation, PDF/WhatsApp device checks and Owner UAT remain open. No production write/migration/deployment promotion or PR merge.
- APK uses Android Debug signer; original production keystore unavailable. Windows publisher signature not verified.
- Original two-page invoice PDF sample recovered/inspected; separate outstanding-statement sample not located.
- Exact Master Completion Mandate, complete five-phase handover package and Part 2–5 work orders were not accessible in the current conversation or repository snapshot. The previous ChatGPT reference was not accessible as authenticated conversation content. Do not claim these were reviewed or infer later requirements.

See `AI_HANDOVER/RESUME_STATE.md` and `AI_HANDOVER/PART_1_CHECKPOINT_2026-12-28.md`.

---

# 2.21.0 UPDATE CANDIDATE — 16 December 2026

- Branch: `update/prime-auto-care-premium-3d-release`
- Target version: 2.21.0
- Android package: `com.washdesk.carwash.v52`
- Production baseline remains recorded as 2.20.13 until a new release is verified and promoted.
- Implemented on branch: new procedural Three.js public/booking hero, booking rate guide, quote-only service enquiries, 08:30–19:30 defaults, private 5 paid + 1 free local loyalty calculations and Owner enable/disable control.
- Production Supabase settings were read-only checked; hours already 08:30–19:30. No live database mutation or migration was applied.
- Android CI workflow now supports the original release keystore through encrypted GitHub Actions secrets. It falls back to debug APK only when all signing secrets are absent. APK certificate compatibility still must be checked.
- CI run, artifact downloads/checksums, Vercel preview and real-device acceptance are pending.
- Loyalty is not yet protected by an atomic server-side ledger. Do not promise cross-device simultaneous redemption safety.
- Do not merge to `main` or switch production aliases until all gates pass.
- Detailed instructions: `car-wash-erp/docs/AI-HANDOVER-2.21.0.md`.

---

# Current verified release — 12 December 2026

## Build
- Version: 2.20.13
- Android ID: com.washdesk.carwash.v52
- PWA cache: v54
- Source PR #118 merged.
- Main merge commit: 83e1420cb0c74f31b96469953d827704a2e54f60
- CI run #698 passed all four jobs: Android APK, Windows EXE, backend type-check and full release packaging.
- CI validated Android manifest v52 and DEX registration of WhatsAppBusinessPlugin.
- Release-package SHA256SUMS.txt verified all eight packaged files.

## What changed
- Android invoice and outstanding PDFs now use native PdfDocument instead of the WebView PDFMake getBlob callback that timed out in v51.
- Outstanding Download writes to public Downloads using MediaStore and returns a saved URI; success is only shown after that confirmation.
- Outstanding Share uses the same bill-wise native PDF and FileProvider URI; it attempts WhatsApp Business direct customer routing and falls back to Android chooser.
- Create Bill generates a native invoice PDF and opens WhatsApp Business with the thank-you / payment status caption. An optional local save failure does not stop the WhatsApp attachment handoff.
- Added optional payment reference / UTR in bill initial payment, Add Payment and Edit Payment; displayed in payment history and outstanding statement.
- Customer/CRM vehicle segment cards are interactive filters.
- Mobile Customers uses cards; desktop keeps its table.
- CRM shows latest-service >7-day overdue customers by name/date/vehicle and separate manual overdue tasks.
- Offers contains a targeted customer campaign picker filtered by channel consent, vehicle segment and phone. Existing group-post workflow remains separate.
- Taxi rate-update drafts in English/Hindi/Gujarati with owner-confirmed prices/effective date and manual one-by-one recipient review.
- CRM recipient history reads actual campaign queue records; Edge Function v2 now returns campaign/customer IDs, recipient, provider state and timestamps, gated to Owner role.
- Booking confirmation display is quicker.

## Production/backend
- Existing Supabase project jkjudmkqaebrgllemris remains ACTIVE_HEALTHY.
- communication-api Edge Function deployed as version 2, status ACTIVE, verify_jwt=false; manual JWT/workspace role verification remains inside the function.
- No database migration was needed. No SQL schema, customer, invoice, payment, payroll or inventory data was reset or rewritten.
- Recipient-level campaign history is Owner-only.
- Automated provider campaign sends depend on Meta/Exotel secrets, approved templates and PAC_WORKER_SECRET/scheduler setup. Missing readiness is reported; no automated sending is claimed.
- Background push is not enabled in the v52 APK without matching Firebase config and service-account setup. Local/foreground alerts remain.

## Physical release gate
- CI success is not device acceptance. The actual Infinix NOTE 60 Pro / XOS 16.3 test must confirm:
  1. Outstanding statement generation and Downloads URI/file.
  2. Outstanding WhatsApp attachment + correct customer + caption.
  3. Create Bill invoice PDF + correct customer + payment thank-you caption.
  4. CRM segment filters, 7-day overdue list, campaign audience names/statuses and Taxi rate workspace.
- WhatsApp may ignore the undocumented JID extra. When it does, share-sheet fallback requires manual customer selection. The user must verify recipient, PDF and caption and press Send.
- APK is debug-signed; production keystore not supplied. Install v52 side-by-side; keep older apps and verify cloud sync/backups before retiring anything.

# Historical release notes
# Current release — 09 December 2026

Prime Auto Care / WashDesk **2.19.0** is the current released implementation. The 2.18.0 details below are retained as historical baseline context.

- Source repository: `zaid404sec/zaid404sec`, branch `main`.
- Release PR: [#98](https://github.com/zaid404sec/zaid404sec/pull/98) (merged).
- Release commit: `768807a1a8d6f38e96adb9a477a258b3ac78634e`.
- Production customer booking page: `https://prime-auto-care-sigma.vercel.app/booking/`.
- Production business website: `https://prime-auto-care-sigma.vercel.app/`.
- Vercel deployment: `dpl_E6KhSwsVQTD663VLusxsD9HXhJD2` (READY; both existing aliases attached).
- Supabase `booking-api` Edge Function: version 25, ACTIVE, JWT verification enabled.
- Added server-only FCM token registry `pac_booking_push_tokens` with RLS, no browser-role grants, and the auth-user foreign-key index. Existing business and payroll data was not reset or rewritten.
- Android 2.19.0 APK: package ID `com.washdesk.carwash.v38`; debug-signed and side-by-side. Keep the existing installation until data continuity and backup are confirmed.
- The customer booking success page includes the animated car departure and pending booking-reference reveal.
- Firebase Android `google-services.json` and `FIREBASE_SERVICE_ACCOUNT_JSON` are not configured. The FCM code path is installed, but closed-app Android push is not active until both are configured and tested.
- Offline CRM draft generation uses stored facts and built-in language rules; it is not a bundled large language model.
- Read `AI_HANDOVER/RELEASE_2.19.0_STATUS.md` and `car-wash-erp/docs/FCM-BOOKING-PUSH-SETUP.md` for the exact scope and setup steps.

---

# Current verified state — Prime Auto Care / WashDesk 2.18.0

_Last verified: 9 December 2026 (Asia/Kolkata)_

## Release and source control
- Repository: https://github.com/zaid404sec/zaid404sec
- Default branch: `main`
- Release commit: `81c1872a4bfede69198ef0bf8d7170e0e933f70a`
- Pull request: #96 — merged.
- Application version: **2.18.0**
- Android package ID: `com.washdesk.carwash.v37`
- GitHub Actions main-branch release run: https://github.com/zaid404sec/zaid404sec/actions/runs/48276616761
- Verified main-run results: Android APK PASS; Windows x64 installer PASS; Supabase Edge Function type-check PASS; source, complete handover and full release package PASS.
- APK: 56,701,224 bytes. Windows NSIS installer: 107,666,918 bytes.
- Full release artifact ID: `16268793177`; project source artifact ID: `16269941834`; complete handover artifact ID: `16269537315`.
- CI APK is debug-signed and v37 side-by-side. It does not replace the supplied v35/2.16.0 app. Original production signing keystore remains unavailable.

## Verified 2.18.0 changes
- Android OCR uses Capacitor Camera 8.1+ `takePhoto()` and `chooseFromGallery()`; ML Kit receives a local file URI.
- Windows Electron packaging includes the booking and vehicle scanner runtime bundles. Electron's main process opens the business-manager `index.html`, not the public customer booking page.
- CRM includes offline smart WhatsApp drafts if remote free AI is unavailable. If the server-side OpenRouter free key is configured, remote generation is attempted first. Messages are never auto-sent.
- Customer → View → Share outstanding bills on WhatsApp lists each unpaid bill's number, date, vehicle, bill amount, paid amount and balance, plus total outstanding.
- Android tries WhatsApp Business first and falls back to the normal WhatsApp handler.
- Android booking and opening reminder channels use an original generated three-note WAV chime.
- Offline cache advanced to v41.
- Existing payroll, inventory mL/L conversion, invoice, customer, staff and business modules remain in the shared app source.

## Website and booking portal — production deployment verified
- Business website: https://prime-auto-care-sigma.vercel.app/
- Customer booking: https://prime-auto-care-sigma.vercel.app/booking/
- Vercel project: `prime-auto-care`, project ID `prj_TDEAylEd55OPJKN7oXgI7IoEFNAP`.
- Production deployment: `dpl_GfnTbnEzDmYQ4U3nwBpXsBSV7pMu`, state READY.
- The 2.18.0 commit's public website and booking HTML were deployed to the existing production alias. Vercel build log says "Deployment completed".
- Both pages retain responsive glass/3D motion. Booking confirmation explicitly says request received and PENDING until Prime Auto Care confirms it; do not misrepresent a request as a confirmed appointment.

## Remaining setup / acceptance items
- **Closed-app Android booking push is NOT yet operational.** The repository has no Firebase `google-services.json`, FCM sender/service-account credential, or push-token registration. Current app polling/local notifications work only while the app is running. Add FCM using a Firebase project and securely configured credentials before claiming delivery when the app is fully closed.
- Android custom chime applies to local booking and opening reminder channels. Test it on the actual phone; Android users can mute or change a notification channel in system settings.
- Windows OCR is not a native ML Kit target in this build; the Windows business manager works, but vehicle number entry remains manual unless a Windows OCR implementation is added.
- CRM remote AI still needs a server-side OpenRouter free-tier key in Supabase Vault; offline smart draft fallback works without it.
- Manual acceptance testing remains required for camera/gallery OCR, Windows installer startup/login, WhatsApp Business routing, notification sound, real booking arrival, customer outstanding WhatsApp share, cloud data continuity and backup restore.

## Installation and data safety
- Keep the existing 2.16.0/v35 app installed.
- Install v37 side-by-side. Sign in using the existing Owner account `primeautoconsult@gmail.com` and existing password; do not reset Auth or create a new workspace.
- Confirm invoices, customers, payments, inventory, payroll and staff are present; take a fresh backup before removing any old app.
- Never put Firebase service-account credentials, Supabase service-role keys, workspace pairing codes, passwords or signing keystores into source, APK, ZIP or chat.
- Do not reset production Supabase or delete existing business records.

---

## Current verified state — 21 November 2026

Prime Auto Care 2.14.2 is being prepared with one permanent Owner sign-in.

- GitHub baseline before this change: `main` commit `e053208b11603816cfc9d8185304e4838d0888af` (2.14.1).
- Feature branch: `fix/prime-auto-care-2.14.2-single-owner-login`.
- Planned app version: 2.14.2; Android package ID: `com.washdesk.carwash.v31`; service-worker cache: v37.
- Single Owner email shown by the application: `bmumz3909@gmail.com`. The login screen has one fixed email field and one password field.
- The former secondary email is no longer on the app allowlist, is demoted to Member, and its booking-notification admin permission is revoked.
- The legacy anonymous canonical snapshot identity remains the data storage key, but its workspace role and old booking-device authority have been demoted/revoked. Do not change the canonical snapshot pointer or delete business data.
- Live Supabase migrations applied: `20261121102050_prime_auto_care_single_owner_login_20261121` and `20261121102515_disable_legacy_anonymous_owner_login_20261121`.
- The Auth password was not changed by the connected tools in this run. A generated replacement password must be set for the existing primary Auth user before claiming live password login works. Never embed it in source or APK.
- Owner login is designed to grant full Owner business and booking access on every installation with no separate Owner device approval. Staff workflows remain separately permissioned.
- The 2.14.2 CI build and live primary-password verification are still pending.
- Preserve the existing website and customer booking routes. No web deployment change is part of this app login patch.

---

## Latest release candidate — Prime Auto Care 2.13.4

_Last updated: 20 November 2026 (Asia/Kolkata)_

This section records the five-device access redesign being prepared for release. Do not reset the live workspace or customer/business records.

### Public websites — already live
- Business website: https://prime-auto-care-sigma.vercel.app/
- Customer booking page: https://prime-auto-care-sigma.vercel.app/booking/
- Both pages were previously fetched from Vercel with HTTP 200 and `Content-Type: text/html; charset=utf-8`.
- Website source: `car-wash-erp/website/index.html`; booking source: `car-wash-erp/website/booking/index.html`.
- Vercel project: `prime-auto-care`, project ID `prj_TDEAylEd55OPJKN7oXgI7IoEFNAP`.
- GitHub auto-linking is not configured; direct Vercel deployment was used for the existing public pages.

### Workspace and access model
- Supabase project: `jkjudmkqaebrgllemris`.
- Workspace: Prime Auto Care, ID `9cd6c212-f1fa-4758-bb5e-23758dabfaa7`.
- Preserve the canonical Owner identity and existing workspace membership.
- Existing 64-character workspace pairing credential remains the device's one-time workspace join credential. It must never be placed in source, ZIP files or public documentation.
- The 2.13.4 candidate adds Owner-approved device records with a maximum of five active devices including the Owner Phone.
- Intended devices: Owner Phone; Dad Phone 2; Dad Phone 3; Manager Phone 4; Manager Laptop.
- Phones are alert-only by default. The Owner may approve the Manager Laptop as the one additional device with Accept/Reject permission.
- The Owner Phone retains full administration and booking authority.
- The Manager Laptop is limited server-side to Accept and Reject. It cannot Complete/Cancel or change booking settings.
- Device requests must be paired to the workspace first, then approved in Bookings by the Owner. The Owner can revoke devices.
- No shared permanent 8-digit booking PIN is used. The number `26102005` shared in chat is not stored or used as a credential.

### API and migration
- Additive migration: `car-wash-erp/supabase/migrations/20261120150000_owner_managed_five_device_booking_access.sql`.
- New table: `public.pac_booking_devices`.
- The migration seeds the canonical Owner as the first active device and does not delete or rewrite historical workspace memberships or business records.
- New API actions: request, review and revoke booking-device access.
- Notifications and acknowledgements require an active authorised device.
- Status changes require Owner or approved Manager Laptop permission. The Manager Laptop can only confirm or reject.
- Per-device notification receipts remain independent.
- Migration and Edge Function deployment must complete before the 2.13.4 app is used in production.

### Notifications
- Android local notifications require app runtime and notification permission.
- Desktop browser/Electron notifications require app runtime and OS/browser notification permission.
- FCM background push for a fully closed Android app is not yet configured; do not claim it is operational until FCM credentials, token registration, sender and handset tests are complete.
- Desktop closed-browser push also needs Web Push subscription and VAPID credentials.
- SMS/WhatsApp are separate paid/provider integrations and are not part of this no-cost push implementation.

### Build and release
- Candidate source version: 2.13.4.
- Android application ID remains `com.washdesk.carwash.v24`.
- The CI Android APK is debug-signed by the runner unless the original production keystore is available. It is not safe to overwrite the currently installed Owner app with a differently signed APK.
- Use the repository's build workflow to produce the APK, Windows EXE, project source archive, complete repository handover and checksums.
- Verify the full workflow run and artifacts before distribution. A PR-only workflow run is a test build; merge/deploy state must be verified separately.
- Never package the original Android keystore, passwords, Supabase service-role key, FCM service account, OAuth secrets, workspace pairing credential or environment files.

### Source locations
- App UI: `car-wash-erp/index.html`
- Booking API client: `car-wash-erp/src/bookings.js`
- Booking API: `car-wash-erp/supabase/functions/booking-api/index.ts`
- Database migration: `car-wash-erp/supabase/migrations/20261120150000_owner_managed_five_device_booking_access.sql`
- Android/Electron packaging: `.github/workflows/build-installers.yml`
- Detailed device workflow: `AI_HANDOVER/BOOKING_NOTIFICATIONS.md`

---

# Current verified state — 20 November 2026

> This current-state section supersedes older historical status notes below. Preserve the existing data and original Workspace Owner.

## Source control and build
- Repository: https://github.com/zaid404sec/zaid404sec
- Production baseline: `main` commit `03191af76a703cb341eca88ac651bc331a935a32`, WashDesk 2.13.
- Active PR: [#68 — Google Review Vault pairing and booking fixes](https://github.com/zaid404sec/zaid404sec/pull/68).
- Current application-code commit: `39b2205860587b52cbadb5a1933e91c2ab497014` (WashDesk 2.13.1).
- Latest complete CI run: [Run #445972](https://github.com/zaid404sec/zaid404sec/actions/runs/44597254275); Android APK, Windows installer, Google/Booking Edge Function type-check, and full release packaging all passed.
- Main app package remains `com.washdesk.carwash.v24`.

## Production Supabase
- Project: `jkjudmkqaebrgllemris`, status `ACTIVE_HEALTHY`, region `ap-northeast-2`.
- Active functions: `google-review-api` v10, `google-review-oauth-callback` v4, `google-review-worker` v6, `google-review-pubsub-webhook` v2, `booking-api` v10, `prime-auto-care-website` v2, `prime-auto-care-booking` v2, `prime-auto-care-site` v3, `public-reviews` v3.
- Business website: https://jkjudmkqaebrgllemris.supabase.co/functions/v1/prime-auto-care-site/
- Public booking page: https://jkjudmkqaebrgllemris.supabase.co/functions/v1/prime-auto-care-booking
- Google Review Center's saved `website_url` already points to the Supabase business website, not GitHub Pages.

## Booking and notifications
- Public booking is enabled for `prime-auto-care`, Asia/Kolkata, 08:00–19:00, 30-minute slots, capacity 1, 14-day horizon.
- The booking database uses a per-workspace/per-day PostgreSQL advisory transaction lock and checks overlapping pending/confirmed/rescheduled bookings before insert. This prevents two simultaneous requests from claiming the same capacity slot.
- Booking API v10 supports owner-issued one-time phone pairing codes (8 digits, 10-minute expiry, single use) and per-device receipts. Acknowledging an alert on one phone does not clear it for other phones.
- Last database check: 34 paired workspace members, 1 non-owner notification admin plus the original Owner (2 authorised phones total), 0 unused pairing codes, 0 per-device receipts, 0 booking records and 0 booking notification events. Generate a separate code on the original Owner phone for each of the other two phones; each signed-in paired device redeems its own code.
- Booking creation and accept/reject/cancel status changes now create notification events atomically in PostgreSQL. Paired devices subscribe to Supabase Realtime with fallback polling. Android local notifications require the app to be active and permission granted; background delivery while fully closed still requires remote push/FCM.

## Google Reviews setup
- Vault-backed OAuth app config, OpenRouter key storage and Pub/Sub worker secret storage are implemented and deployed.
- Last database check: 0 OAuth app configs, 0 original-owner OAuth connections, 0 OpenRouter Vault keys, 0 Pub/Sub worker secrets and 0 enabled Google Review notification settings.
- Google Basic API Access approval, original-owner Google OAuth consent, Pub/Sub topic/subscription/OIDC configuration and a replacement AI key are still required. Auto-replies remain disabled by default.
- An OpenRouter key was exposed in chat. Revoke it and create a replacement; enter the replacement only through WashDesk Setup. Never commit or reuse the exposed key.

## 2.13.1 release baseline
- Half-day attendance salary deduction is exactly 50% of the calendar-day rate.
- Dark Liquid Glass app and booking UI are implemented; printed invoices remain paper-white.
- Dashboard automatic full reloads are reduced; manual refresh is available.
- Vehicle categories distinguish Private Car, Private SUV, Taxi and Commercial Transport.
- Android signing: the 2.13.1 debug APK certificate differs from the 2.11.0 APK certificate. Do not install it over the existing v24 app. No original keystore was found. See `AI_HANDOVER/ANDROID_SIGNING_STATUS.md`.
- Keep old source, APK, business records and existing owner identity intact. Never reset or reseed production data.

---

# Project state — Prime Auto Care / WashDesk

_Last verified: 19 November 2026_

## Current source of truth

| Item | Current verified value |
|---|---|
| GitHub repository | https://github.com/zaid404sec/zaid404sec |
| Default branch | `main` |
| Current main commit | `dd88813195b1c3de25e3afb36a9f116e77c85830` |
| Application folder | `car-wash-erp/` |
| App name | Prime Auto Care |
| App version | **2.11.0** |
| Android application ID | `com.washdesk.carwash.v24` |
| Capacitor | 8.x |
| Build environment | Node 22, Python 3.12, Java 21 |
| Release PR | [#58 — merged](https://github.com/zaid404sec/zaid404sec/pull/58) (scoped Google Reviews access) |
| Main release build | [Run #259 — Android, Windows, backend check and release packaging succeeded](https://github.com/zaid404sec/zaid404sec/actions/runs/44346528699) |
| Website deployment | [Pages run #75 — build succeeded, deployment failed](https://github.com/zaid404sec/zaid404sec/actions/runs/44346528672) |
| Supabase project | `jkjudmkqaebrgllemris` |
| Supabase project URL | https://jkjudmkqaebrgllemris.supabase.co |

The 2.11.0 Android APK retains package ID `com.washdesk.carwash.v24`. The CI workflow signs debug builds with a runner-generated key; package-ID continuity does not guarantee signature continuity. Do not uninstall v23 or v24, and do not overwrite the working v24 until the signing certificate matches and data continuity is checked.

## Version 2.9.2 release summary (historical)

The latest main-branch release is 2.11.0; see the successful GitHub Actions run #259 and the 2.11.0 release artifacts.

PR #56 added the Number & notification group manager under Offers & WhatsApp.

- Add, edit and remove named Indian mobile contacts.
- Validate ten-digit Indian mobile numbers and +91-prefixed numbers; prevent duplicate numbers.
- Assign one or more groups: Attendance, Expenses, Staff & payroll, Operations, Sales & bills, Inventory and Offers.
- "All contacts" includes every saved recipient.
- Prepare date-scoped attendance and business-expense messages. Personal/household expenses, salaries and staff advances are excluded from the business-expense summary.
- WhatsApp is manual and one-to-one. The owner reviews and presses Send; there is no silent WhatsApp broadcast or automatic group addition.
- Contact records are persisted in the app's existing database and synchronize through the WashDesk cloud merge path.

The production Supabase migration `20261118050000_add_message_recipients_sync_merge` is applied. It extends the existing `washdesk_merge_sync(jsonb)` collection list with `messageRecipients`; it does not reset the database or rewrite old business records.

## Product capabilities

- Customers, vehicles, service catalogue, price lists and visit history.
- Multi-line invoices, financial-year numbering, discounts, configured GST, partial payments, due balances, A4 PDFs and WhatsApp handoff.
- Inventory, stock movements, purchases, low-stock notices and consumable recipes.
- Staff directory, individual attendance, shifts/hours, salaries, advances and payroll reports.
- Daily/monthly reporting, CSV/Excel/PDF exports, dashboard analytics, backups and restore.
- Local reminder notifications, offline app shell, shared Supabase sync and WhatsApp offers.
- Google Review Center UI, AI analysis/copy generation, reply drafts and notification workflow source code. Live Google API integration is not yet operational; see the deployment state below.

## WashDesk 2.12.0 development candidate (not yet released)

The current feature branch is feature/washdesk-2.12.0-bookings-google-reviews and pull request #65. It extends 2.11.0 with persisted booking urgency, booking filters, private owner/paired-desk booking notifications, Android system alerts while the app is active, Google reply moderation-state tracking and a public Google reviews website feed. The paired v24 account remains a member and has a separate booking-notification permission; the original Workspace Owner is unchanged. It must not be treated as the current main release until PR #65 is merged and the main-branch APK/EXE/source artifacts pass verification.

Production-side additive migrations have been applied for booking urgency/notifications, foreign-key indexes, and the scoped paired booking-alert permission. The deployed booking API is version 2 (the candidate v24 alert-permission check still needs deployment after merge); Google Review API version 7, Google review worker version 4, and public-reviews feed version 1 are active. The v24 member has one active booking-notification grant and remains a member. Google OAuth credentials, synced reviews and Pub/Sub events are still zero; no auto-reply is enabled. WhatsApp booking alerts are not configured: booking settings default to in-app and there is no WhatsApp sender/recipient/template configuration on the workspace yet.

## Production Supabase database state

The existing project is ACTIVE_HEALTHY on PostgreSQL 17. The following additive migrations were successfully applied:

1. `20261112000100_communications_automation`
2. `20261117000100_google_reviews`
3. `20261118000100_google_review_pubsub`
4. `20261118050000_add_message_recipients_sync_merge`
5. `prime_auto_care_communications_automation_20261112`
6. `20261118082000_google_review_admins`

Verified after deployment:
- Existing `washdesk_sync` snapshot row still present.
- Existing Prime Auto Care workspace still present.
- 24 existing workspace-member records still present.
- New `pac_communication_*` and `pac_google_*` tables exist with RLS enabled.
- All seven deployed Edge Functions are ACTIVE; `google-review-api` and `google-review-oauth-callback` are version 2.
- `pac_google_review_admins` is active with no authenticated policies or grants; `anon` and `authenticated` have no access, and `service_role` is the only granted role.
- v24's ordinary workspace membership remains `member` and has one active `google_reviews_admin` permission. The original Workspace Owner record is unchanged.
- Google review tables still contain zero OAuth credential rows, synced review rows, Pub/Sub event rows and sync-log rows; no notification setting is enabled.
- Google review tables currently contain zero OAuth credential rows, synced review rows, Pub/Sub event rows and sync-log rows; no notification setting is enabled.
- A v24-specific Google Reviews admin change is under PR #58. Its additive migration and scoped grant are not yet applied to production.
- The server merge function contains `messageRecipients`.

Do not run setup SQL again as an update shortcut. Do not reset, drop, truncate or reseed production business tables.

## Remaining external activation work

| Workstream | Verified status | Required next action |
|---|---|---|
| Public website | Not live yet. Latest Pages run #67 built and uploaded the site, but its deploy job failed. | Repository Settings → Pages → Build and deployment → Source = GitHub Actions, then rerun the Pages workflow. Confirm the URL opens publicly. |
| Add website to Google Business Profile | Not verified / not done. | After the website is live, add https://zaid404sec.github.io/zaid404sec/website/ under Edit profile → Contact → Website. |
| Google Basic API Access | Approval not verified; no approved Cloud project/quota was seen. | Complete Google’s Basic API Access request using the Cloud project number and a GBP owner/manager account. Google approval is external. |
| Supabase Edge Functions | Seven functions are ACTIVE; Google Review API and OAuth callback are version 2. | Configure Google secrets and verify OAuth/API access. |
| Google OAuth | No OAuth credential rows are stored. | Configure the server secrets, then complete primary-owner OAuth after Google API access is approved. |
| Live review sync / alerts | No synced reviews, sync logs, Pub/Sub events or enabled notification settings. | Complete Google API access/OAuth and Pub/Sub configuration, then test sync and push delivery. |

Google's current prerequisites include managing a verified Business Profile that has been active for more than 60 days and having the business website listed on that profile. The applicant also needs the Google Cloud project number and must submit the Basic API Access application using an email listed as a Business Profile owner/manager. See https://developers.google.com/my-business/content/prereqs.

## Security and data continuity

- Client application uses the Supabase project URL and publishable key; these are not service-role credentials.
- Google OAuth tokens are designed to be encrypted server-side; service keys and Gemini keys must never enter the APK or frontend bundle.
- Never store a workspace pairing code, OAuth secret, Gemini key, database password, service-role key or private SSH key in GitHub source, ZIP files, screenshots or chat.
- Complete handover includes SSH setup instructions and repository remotes only. SSH private keys must be generated and kept on the developer's own device.
- Keep v23 installed while checking v24. Confirm same workspace pairing or restore a verified backup before moving business operations to v24.
- CI success is not manual Android handset testing. Verify PDFs/WhatsApp handoff, notification permissions, cloud sync after offline/online transitions and backup restoration on a real device.

## Release artifacts from main run #259 (current 2.11.0)

Workflow: https://github.com/zaid404sec/zaid404sec/actions/runs/44346528699

Workflow: https://github.com/zaid404sec/zaid404sec/actions/runs/44269802537

| Artifact | GitHub Actions artifact ID |
|---|---:|
| Android APK | `14445443985` |
| Windows installer | `14447435137` |
| Application source ZIP | `14446197184` |
| Complete repository / AI handover ZIP | `14445219150` |
| Combined APK + EXE + source + handover package | `14446242152` |

Artifact archives expire under GitHub's retention policy; download and keep a local copy. SHA-256 files are included inside the combined release package.

## Safe release process

Read `AI_HANDOVER/SAFE_CHANGE_RULES.md` before modifying anything. Work from current `main` on a feature branch, make a narrow diff, add regression coverage, pass PR validation, merge only after checks pass, then verify the main build and retrieve its actual artifacts. Update this document and the handover ZIP after each production release.

Historical 2.8.4 and earlier release notes remain in the repository for traceability; they are not the current app version.
\n\n## 2.20.6 candidate changes (PR #109)\n- Invoice and outstanding PDFs retain the selected customer number; no generic share chooser fallback that loses recipient context. The app still requires the owner to review and press Send.\n- Outstanding statement caption now includes bill-wise due details, total due, and a personalised Prime Auto Care thank-you/payment follow-up. The existing A4 PDF template remains the source of the bill-wise statement.\n- Customer profile adds Edit customer details / mobile. It validates duplicate/invalid numbers and updates future WhatsApp destinations without changing customer IDs or invoice/payment relationships.\n- Plate OCR joins adjacent lines (e.g. GJ 05 + AV-8-6-6-0) and handles common O/Q/D, I/L, S, Z, B glyph confusions in numeric segments.\n- App version 2.20.6, Android package v45, browser PWA cache v47.\n- PR: https://github.com/zaid404sec/zaid404sec/pull/109. CI and real-device acceptance are pending.\n