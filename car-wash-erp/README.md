# Prime Auto Care / WashDesk 2.22.8 — current implementation candidate

The active implementation is PR #129 on `work/pac-complete-implementation-20261227`:
https://github.com/zaid404sec/zaid404sec/pull/129

The current candidate is **Open / Draft / Unmerged**. Latest verified GitHub Actions run (28 December 2026) passed Android APK, Windows installer, source/handover packaging, website, 3D and public booking smoke checks. These are CI build checks, not physical installation or production acceptance.

Current public production routes (not yet updated from PR #129):
- Main: https://prime-auto-care-sigma.vercel.app/
- Booking: https://prime-auto-care-sigma.vercel.app/booking/

Read first:
1. `../AI_HANDOVER/RELEASE_HANDOVER_2.22.8.md`
2. `../AI_HANDOVER/PAC_EXECUTION_PLAN.md`
3. `../AI_HANDOVER/PAC_IMPLEMENTATION_AUDIT_2026-12-28.md`
4. `../AI_HANDOVER/PAC_COMPLETE_NO_REGISTER.md`

**Release blockers:** Android APK is debug-signed and not proven compatible with the installed production certificate; Windows EXE is unsigned; Vercel PR preview and visual review are not verified; no physical device UAT has passed. Production Supabase was not migrated or reset. Keep existing installations and production data intact.

---


# Prime Auto Care / WashDesk 2.20.6 — candidate update

PR #109 is open: https://github.com/zaid404sec/zaid404sec/pull/109

- App version 2.20.6; Android package com.washdesk.carwash.v45 (debug-signed side-by-side).
- Invoice/outstanding PDF handoff is kept bound to the saved customer number; generic chooser fallback removed.
- Outstanding PDF caption includes bill-wise due amounts and total outstanding; customer mobile can be edited from the customer profile.
- Indian plate OCR now joins adjacent lines and handles common OCR glyph confusions in numeric segments.
- CI and physical Android acceptance are pending. Read docs/Prime-Auto-Care-2.20.6-SETUP-AND-STATUS.txt and ../AI_HANDOVER/RELEASE_2.20.6_STATUS.md.

---
# Prime Auto Care / WashDesk 2.20.2 — WhatsApp PDF FileProvider hotfix

Initial PR #104 (dedicated FileProvider collision fix) is merged. Safe-install follow-up PR #105 is pending: the Android package ID is `com.washdesk.carwash.v41`, so this build can be installed beside the currently installed v40 app.

CI APKs are debug-signed; the original production signing keystore was not supplied, so do not assume an in-place update over v40. Keep v40 installed. v41 has separate local app storage: verify Owner sign-in, cloud-synced business data and a backup before retiring v40. Unsynced offline-only records do not migrate automatically.

Read `docs/Prime-Auto-Care-2.20.2-SETUP-AND-STATUS.txt` and `../AI_HANDOVER/RELEASE_2.20.2_STATUS.md` for the FileProvider fix, stage diagnostics and handset acceptance procedure.

---

# Prime Auto Care / WashDesk 2.20.2 — WhatsApp PDF FileProvider hotfix

Candidate: PR #104 is open; CI and Owner handset testing are required before production acceptance. Android package ID remains `com.washdesk.carwash.v41` to update 2.20.1 in place. Read `docs/Prime-Auto-Care-2.20.2-SETUP-AND-STATUS.txt` and `../AI_HANDOVER/RELEASE_2.20.2_STATUS.md` for the provider collision assessment, implementation and tests.

---

# Prime Auto Care / WashDesk 2.20.1 — WhatsApp Business routing fix (candidate)

**Candidate status:** PR #103 is open; release CI and the actual Owner handset test must pass before this is considered production accepted.

- Android package ID: `com.washdesk.carwash.v41` (side-by-side install; keep previous v39/older app).
- WhatsApp Business package: `com.whatsapp.w4b`; sender account +91 77779 70261; recipient is the customer's saved mobile number.
- Root cause fixed: the previous Android build passed an `intent://` string through Capacitor AppLauncher and did not verify `completed:false`.
- New native plugin: `android-native/WhatsAppBusinessPlugin.java`, generated and registered by `scripts/configure-android-whatsapp.mjs`.
- Paths covered: invoice save, invoice repeat-share, customer outstanding PDF, CRM follow-up/service reminder, and payment confirmation.
- PDF share includes ACTION_SEND / FileProvider URI / caption plus an undocumented WhatsApp JID hint; WhatsApp may ignore it for a first-time chat. Owner reviews and presses Send.
- Read `docs/Prime-Auto-Care-2.20.1-SETUP-AND-STATUS.txt` and `AI_HANDOVER/RELEASE_2.20.1_STATUS.md` before making changes.

---

## Why this update exists
The Windows installer already contains the complete business-manager interface. When Windows is signed in as a Staff / Member device, the secure role navigation intentionally shows Bookings only. The Bookings screen exposed a device-pairing selector but did not provide a direct route to the existing registered Owner sign-in form, which is located in Business Settings that Members cannot open. This made a valid Owner laptop appear to be a Booking-only application.

## Changes
- Add a direct **Sign in as Owner** action on Bookings for sessions that are not currently Owner sessions.
- Open the existing registered Owner email/password sign-in flow from that action.
- Reuse Supabase Auth and the existing server-side workspace role check. The session is accepted only when the existing account is verified as the workspace Owner.
- After successful Owner authentication, restore the existing shared cloud workspace and open the full Dashboard/navigation.
- Keep Staff / Member accounts restricted to Bookings. PAC Owner Code remains limited to booking-device access and cannot promote a device or grant business-management permissions.
- Detect Electron desktop and preselect **Windows Laptop / Laptop** in the device pairing panel; Android defaults remain mobile-oriented.
- Replace the obsolete “Offline-first starter edition” sidebar label with accurate Prime Auto Care Business Manager wording.
- Advance service-worker cache to v44 so older cached app shells are not reused.
- No database schema, user role, Owner password, customer record, booking, invoice, payment, payroll, stock, or business data is reset or rewritten.

## Owner laptop recovery
1. Open Prime Auto Care on Windows.
2. Open Bookings and select **Sign in as Owner**.
3. Sign in with the existing registered Owner email and its current Supabase password.
4. Wait for cloud data restoration; the app should open Dashboard with the complete business navigation.
5. Staff / Member devices must continue using the PAC Owner Code only for explicitly permitted booking access.

## Release and acceptance boundary
Automated syntax, source regression, Android APK, Windows EXE, backend checks, and package CI must pass. A CI build does not replace testing on the actual Android phone and Windows laptop. Verify Owner login, module access, invoice calculations, existing shared data, synchronization, and staff restrictions on both platforms before treating the release as physically accepted.

## Signing and SSH safety
The original production Android signing keystore and private SSH key are not part of this repository handover. Do not put a private SSH key, Supabase service-role key, Firebase private key, or Owner password in source, APK, EXE, artifacts, or ZIP files. Use the GitHub connection or a locally held SSH private key; only a public SSH key may be registered with GitHub.
\n---\n\n# WashDesk 2.17.0 — Prime Auto Care (9 December 2026)

## 2.17.0 update scope

- Payroll start is **14 November 2026**. October is marked unavailable; records before app launch are not generated.
- The selected month calculates only its attendance, salary settlement and advances issued in that month. Older outstanding advances remain visible as a separate balance and are not deducted from each later month again. Salary payable never goes below ₹0.
- The staff page uses mobile-friendly cards. The simple staff PDF shows date, day, attendance, timing, earned amount, salary paid, adjustments and the amount left to pay.
- Inventory usage is converted to the product's stored base unit: for example, 200 mL is 0.2 Litre. Bill stock validation and stock deduction use the same calculator.
- Saving a bill opens the customer's WhatsApp chat with a short invoice message when a valid mobile number is available. The user must review and press Send. PDF attachment sharing remains available from the invoice Share action.
- Adds a simple CRM page with customer stage, next follow-up date, notes, tasks, and an optional AI-written WhatsApp draft. AI output is draft-only and requires owner review.
- Adds subtle motion/3D depth to the public website and booking portal. Booking form/API behaviour is not changed. Reduced-motion preferences are respected.
- No production customer, invoice, stock, staff or payroll rows are rewritten by the app changes. No destructive database migration is included.

## Important release and limitations

- Android application ID: `com.washdesk.carwash.v36`. This is a side-by-side install identity and preserves the old installed app/data.
- The CI APK uses the debug signing key. An in-place upgrade requires the original production application ID and signing keystore; neither was supplied in this request.
- WhatsApp account selection is controlled by Android and the customer's phone number is the destination. The app cannot force WhatsApp Business instead of WhatsApp where both are installed. The user still presses Send.
- AI uses the existing server-side OpenRouter free-model setup. The Owner must configure the server-side key in Google Review Center → Setup. Free model availability and quotas are provider-controlled. No key is embedded in the APK.
- Physical device validation of the customer's handset, WhatsApp Business selection and camera/OCR is still required after the CI APK is produced.

---

# WashDesk 2.16.0 — Prime Auto Care (7 December 2026)

## What changed in this release candidate

- Payroll months before the configured go-live month (November 2026) are excluded from generated payroll.
- Staff advances are scoped to advances issued by the selected payroll month-end. Salary advances recovered against one payroll month are reconciled against advance-level allocation entries, so a later advance cannot silently inflate an earlier month's recovery.
- Payroll now separates earned salary, cash already paid, recorded advance adjustments, proposed recovery, remaining advance balance and salary payable. Salary payable is clamped at zero; an employee's remaining advance or a recorded overpayment is shown separately.
- Salary statement payment rows are selected by their allocated salary month, even where the actual payment date falls after that month. The statement shows the true payment date and the effective period-eligible advance allocation.
- Invoice save now opens the existing PDF-plus-message share flow. The invoice PDF and prepared message are shared together through the Android share sheet where supported. The user still chooses WhatsApp and presses Send; the app does not claim automatic delivery.
- The same PDF-plus-message path is used by the invoice WhatsApp action.
- Added camera capture and on-device ML Kit Latin text recognition for Indian vehicle registrations in billing, booking completion, invoice editing and Add Vehicle. A detected plate is only inserted after owner/operator confirmation; saving the bill/vehicle remains a separate action.
- Android shell cache version advanced to v39 and includes the scanner bundle.

## Audit findings from the connected owner workspace

- Owner account primeautoconsult@gmail.com is already a workspace member with the owner role.
- The canonical owner snapshot contained 3 staff, 113 attendance rows, 72 staff advances, 116 expenses, 382 invoices, 330 payments, 244 customers and 308 vehicles at the time of this audit.
- The canonical owner snapshot had zero October 2026 attendance rows and zero October 2026 staff-advance entries. The old payroll code nevertheless used the current all-time open advance total when an older month was selected.
- November 2026 advance issuance totals ₹14,680: Ansu ₹5,570, Tushar ₹6,080, Lalo ₹3,030.
- December 2026 advance issuance totals ₹3,930: Ansu ₹1,150, Tushar ₹1,800 and Lalo ₹980. Of Lalo's December ₹980, ₹50 was recorded as recovered on 5 December and ₹930 remained open. This reconciles the December summary ₹3,930 − ₹50 = ₹3,880.
- Lalo's November salary settlement is dated 5 December and allocated to salary month November. It records ₹3,270 cash and ₹3,080 advance adjustment. Advance-level allocation detail shows ₹3,030 against November advances and ₹50 against a 2 December advance. The updated calculation excludes that December-issued ₹50 from November; the live transaction rows were not rewritten.
- No production database rows, Supabase roles, passwords, policies or migrations were changed during this audit/release branch.

## Verification status and limitations

- Source-level regression cases cover the handwritten ₹12,582/₹12,456 = ₹126 case, the ₹12,000 × 12 Present = ₹4,800 case, a month-end cutoff check, February calendar handling, half-day salary, excess advance recovery, later-issued advances, Lalo's ₹50 allocation and plate-format parsing.
- GitHub Actions is the authoritative build/test gate for the APK, Windows EXE, backend checks and packaged source. This release candidate is not declared complete until that workflow succeeds.
- Camera and OCR have not yet been physically tested on an Infinix Note 60 Pro or another handset. Number plate recognition depends on lighting, focus, angle and plate condition; the user must check the detected registration before saving.
- OCR is Android-native. The web booking page and Windows desktop build continue to support manual vehicle-number entry.
- The ML Kit Latin recognition model increases Android APK size. No image is uploaded by this scanner module; recognition is invoked locally from the captured photo URI.
- WhatsApp Business Cloud API settings and communication queue records were empty during this audit. The supported bill flow prepares a PDF and message for manual sharing; it does not send/deliver messages automatically.
- CRM foundations already exist (customers, linked vehicles, invoices/service history, bookings, communications consent and Google review workflows). Dedicated CRM stages/pipeline, task assignment and automated follow-up scheduling are not complete in this release.
- Daily expense, staff ledger and daily-report modules already exist. A complete balanced cashbook with day-close cash count, approval workflow and accountant reconciliation still needs a separate audited phase.
- The logo files and current branding pipeline remain in place. The supplied startup video/screenshots were not available as attachments in this turn, so no claim is made that a physical-device splash/startup defect has been visually verified.
- Existing debug-signing caveat remains: without the original production signing key, this CI APK cannot be guaranteed as an in-place update over a differently signed production installation. Keep the existing installation and export a backup before installing/testing.

## Release identity

- App version: 2.16.0
- Android package ID: com.washdesk.carwash.v35 (retained)
- Owner login: primeautoconsult@gmail.com
- Database: existing Supabase project and existing WashDesk workspace; no reset or migration performed.

---

## 2.14.1 — Owner authentication error clarity (2026-11-21)

- Keeps the simple two-account Owner username/password login from 2.14.0.
- After a failed Supabase password attempt, the login button now returns to **Connect & open Prime Auto Care** (not the old 2.13.x label).
- The error now explains that Supabase rejected the password for the selected existing Auth account. It no longer mixes in PAC Owner Code or legacy workspace pairing instructions.
- Does not bypass Supabase Auth, alter passwords, embed credentials, recreate users or modify workspace data. The password actually stored on the selected Supabase Auth user must match.
- All 2.14.0 invoice date, Cash / UPI payment editing, payment edit/delete and audited invoice cancellation features remain included.
- Android package ID is `com.washdesk.carwash.v30`. This debug CI package installs side-by-side because the production signing keystore was not supplied; retain v29 until cloud login has been verified.

## 2.14.0 — simplified Owner login and invoice corrections (2026-11-21)

- Simplifies Business Settings to a direct Owner username selector (the two existing registered email accounts) plus password. Supabase Project URL and publishable key remain preconfigured and hidden from the normal login layout.
- Removes the in-app Forgot / Reset Password button from the normal login screen. Authentication still uses Supabase Auth `signInWithPassword`; no Owner passwords or bypasses are embedded in the app.
- Restricts the visible Owner login selector to the two registered Owner emails. Both accounts retain the Owner role and full business permissions; other staff sessions remain Bookings-only with Accept / Reject.
- Adds an editable invoice date to new bill creation; existing invoice dates remain editable.
- Adds editable payment method in Edit Invoice and separate recorded-payment editing for amount, date and Cash / UPI method. Payment deletion uses a sync tombstone and recalculates the invoice balance.
- Keeps posted bills in the audit trail. Delete / cancel voids the invoice, excludes it from sales totals and reverses stock; it does not physically erase a posted tax/billing record.
- Retains the canonical shared snapshot ID, both Owner memberships, Realtime sync, foreground refresh and 30-second reconciliation. No new Cloud SQL setup is needed for these UI changes.
- Android package ID is `com.washdesk.carwash.v29`. The debug CI APK installs alongside v28 because the production signing keystore was not supplied. Keep the old app until the new one is verified.

**Credential safety:** passwords are entered at login and are never stored in source or APK assets. Any passwords pasted into chats or tickets should be changed to unique strong values before release.

## 2.13.9 Owner recovery and two-phone cloud reliability (2026-11-21)

- Adds an in-app **Forgot Owner password?** flow for the two registered email Owners, using Supabase Auth password recovery and a v28 Android app link `primeautocare28://auth-callback`.
- Adds a one-time redirect URL allow-list requirement in Supabase Authentication → URL Configuration before requesting the recovery email.
- Both registered email Owners remain members of the same workspace. The original canonical snapshot owner ID is retained; the workspace pointer is not changed to an email account.
- Owner business writes and shared invoice-number generation now enforce `role = 'owner'` in the database functions as well as in the app.
- Realtime updates now refresh the visible screen immediately when it is safe to do so. Incoming changes are deferred during active forms/modals to protect in-progress edits. A 30-second reconciliation and Android foreground refresh recover missed events after sleep or network loss.
- Offline reconnect pulls the latest canonical snapshot before reconciling local edits; it no longer blindly pushes a possibly stale offline snapshot first.
- Cache version is bumped to v34. Android app remains package ID `com.washdesk.carwash.v28` for side-by-side installation.
- Keep the existing 2.13.7 installation and export a backup before validating the new build. The production signing keystore is not included, so the CI debug APK is a separate installation, not an in-place signed upgrade.

## 2.13.8 Owner sign-in failure-state hotfix (2026-11-21)

- Fixed the lingering **Signing in to the registered Prime Auto Care Owner account…** status after Supabase rejects an Owner login.
- The Owner account selector now displays both registered email addresses instead of ambiguous “Owner account 1/2” labels.
- The password field now explains that it requires the selected user's Supabase Auth password, not the PAC Owner Code or the legacy 64-character workspace pairing key.
- An inline error explains what to verify when Supabase returns **Invalid login credentials**. This happens before the app asks the database for the Owner workspace role; rerunning Cloud SQL does not reset passwords.
- The Cloud Sync SQL download is version-labelled 2.13.8 and explicitly documents that it does not manage Supabase Auth passwords.
- Android package ID is `com.washdesk.carwash.v28`. The CI APK installs alongside 2.13.7 because the production signing keystore was not included in the handover.

## 2.13.7 Owner business-app restore and staff booking access (2026-11-20)

### What was fixed
- A fresh install of the Owner app must not be paired through the old 64-character anonymous device key. That key creates a Member session on an already-owned workspace and can make the navigation show Bookings only.
- The Business Settings page now includes **Owner account sign-in**. Select either registered Owner account, enter its password locally in the app, and restore the shared business database. The server must confirm the account's existing workspace role is `owner` before the full business app is enabled.
- The Owner session restores Dashboard, invoices, customers, expenses, staff, inventory, reports, business settings, website/admin functions and the shared records.
- Staff devices continue to use **Bookings → Device Setup → Member → PAC Owner Code → Verify Code & Connect**. Staff see Bookings and can Accept/Reject only.
- The permanent PAC Owner Code remains Owner-managed. Staff cannot access business settings, change the code, alter business records, or remove devices.
- The legacy 64-character workspace pairing SQL function now preserves an existing verified Owner membership and will no longer downgrade it to Member.
- Added migration `20261120190000_preserve_owner_role_on_workspace_pairing.sql` and aligned `cloud-sync-setup.sql`.
- Version 2.13.7 uses Android package ID `com.washdesk.carwash.v27` because the original production signing key was not supplied. Install side-by-side with earlier debug builds and sign in with an existing Owner account to restore all shared business data.

### Fresh Owner install
1. Install Prime Auto Care 2.13.7.
2. Open Business Settings.
3. Under Shared Cloud Database, select the registered Owner email account and enter its password.
4. Tap **Sign in as Owner & restore full business app**.
5. Confirm that Dashboard, invoices, records and other business modules return.

### Staff install
1. Open Bookings.
2. Choose a device label, Mobile/Laptop and Member.
3. Enter the permanent PAC Owner Code created by the Owner.
4. Tap **Verify Code & Connect**.
5. Enable device notifications if required. Staff receive Booking access and Accept/Reject permission only.

# Prime Auto Care Manager — Release 2.13.6

## Permanent PAC Owner Code and booking-only staff access
- Owner Settings is available in **Business Settings** on any device with a verified Owner workspace session. The registered Owner login is `primeautoconsult@gmail.com`; staff and former accounts remain non-Owner. The existing Owner phone can create the code; no second Owner approval or another phone is needed.
- The Owner manually chooses an 8–12 digit numeric **PAC Owner Code** in Business Settings, enters it twice and saves it. Only a secure hash is stored on the server. The code remains active until the Owner changes it.
- Staff select a device label (Dad Phone, Zaid Phone, Jack Phone or Manager Phone), choose Mobile or Laptop, select Member, enter the code in Bookings and connect immediately. No pending approval workflow is used.
- The permanent code grants booking-only staff access: read bookings, receive/acknowledge alerts, and Accept or Reject. It never promotes a Member to Owner.
- Staff devices see only the Bookings module. Other business modules, business data sync, invoice creation, booking settings, PAC Owner Code changes and device removal remain Owner-only. Server-side role checks and database policies enforce the boundary.
- Up to four staff devices can be connected in addition to the Owner phone. The Owner can remove a staff device from Business Settings. Changing the code prevents new use of the old code; existing device access remains until revoked.
- Device type may be Mobile or Laptop. Both types can Accept / Reject when connected with the PAC Owner Code.
- Existing website, public booking portal, bookings, cloud data for Owners, customers, invoices, reports, inventory, staff, persistent Dark/Light mode and other business features are retained.

## Android and Windows release notes
- Version: `2.13.6`.
- Android package ID: `com.washdesk.carwash.v26`, built side-by-side with earlier debug APKs.
- CI Android APK is debug-signed. The original production signing keystore was not supplied, so an in-place update over a release signed with a different key is not guaranteed. Keep the prior app and backup until the new APK is installed and checked.
- Android notifications use the existing local notification / active-app alert flow. Fully closed-app Firebase push delivery is not represented as enabled or verified.
- Build artifacts from the validated GitHub Actions run include the APK, Windows installer EXE, project-source ZIP, full handover ZIP, and complete release ZIP with checksums.

## Owner setup
1. On the existing Owner phone, open **Settings → Business Settings**.
2. Find **Permanent PAC Owner Code**.
3. Choose an 8–12 digit code, enter it twice, and save.
4. Share the code with the intended staff only.
5. To disconnect a staff device, use **Connected staff devices → Remove**. To replace a code, enter and save a new one in the same Owner Settings panel.

See `docs/SIMPLE-DEVICE-PAIRING-2.13.6.md` for the device pairing walkthrough.

# WashDesk 2.13.3 — Prime Auto Care

## Current public endpoints
- Business website: https://prime-auto-care-sigma.vercel.app/
- Customer booking: https://prime-auto-care-sigma.vercel.app/booking/
- Both Vercel routes were verified with HTTP 200 and `text/html; charset=utf-8`. Supabase remains the booking/database backend.

## Current device and booking alert model
- A device joins the shared business workspace once through Settings → Business Settings → Connect / Pair this device using the existing private 64-character workspace pairing credential.
- No separate 8-digit booking-notification code is needed. Workspace members are automatically enrolled for booking-alert access by migration `20261120130000_workspace_members_auto_booking_alerts.sql`.
- Production booking API v19 reports each device's notification permission. Per-device acknowledgement receipts remain independent.
- Android local notifications work while the app is active and OS notification permission is granted.
- Browser/Electron desktop notifications work while the manager app is running after pressing **Enable notifications on this device**.
- Push notifications while the Android app is fully closed are **not yet enabled**. FCM project/service-account setup, device token registration, server-side push sending and closed-app tests remain required.
- Current workspace member identities and notification enrolment were checked: 36 member identities, 36 active booking-alert permission rows. This is not a verified count of physical devices; do not delete old identities without Owner review.

## Operational safety
- Both configured workspace Owner memberships remain intact. No business, customer, booking, invoice or billing records were reset.
- Do not commit or place the workspace pairing credential, Supabase service-role key, Firebase service-account JSON, OAuth secrets or signing key in source archives.
- Android application ID remains `com.washdesk.carwash.v24`. The CI APK is debug-signed and does not match the installed certificate. Do not overwrite the currently working installation; the original production keystore was not found.
- Vercel GitHub auto-linking is not yet configured, so static website source changes still need a manual Vercel deployment.

Full system map, setup, authentication, deployment and safe-change instructions: `../AI_HANDOVER/PROJECT_INDEX.md`.

---
---

## Version 2.12.0 — booking operations and Google reply moderation (release candidate)

- Adds a persisted urgent-priority flag to customer-submitted and staff-created bookings. The existing transaction-safe booking-slot reservation function is preserved and wrapped by a new service-role-only function; no existing bookings or business ledgers are reset.
- Adds booking filters for date range, status, vehicle category, service type, urgent/normal priority, and search across customer name, mobile number, vehicle registration and booking reference.
- Adds private booking notification events. The original Workspace Owner and one separately-scoped paired booking-desk device can read/acknowledge alerts. The v24 account remains a member; this does not promote it to Workspace Owner. The APK polls while active and can display an Android system notification when notification permission is granted.
- Adds optional WhatsApp booking alerts through the existing communication queue. They are queued only after the Workspace Owner configures a destination number, Meta WhatsApp sender credentials and an approved utility template. Production currently remains on in-app alerts; no WhatsApp sender, recipient or approved template is configured. A queued message is not represented as delivered.
- Extends the public booking form with an optional urgent-request flag. All customer requests remain Pending until staff confirms them; urgency does not bypass availability, capacity or opening-hour checks. The booking page can be copied or shared as a link.
- Adds a privacy-limited public Google review feed for the business website. It displays only genuine synced reviews; a business reply is shown publicly only when Google reports its reply state as APPROVED. No sample testimonials or fabricated ratings are used.
- Stores and displays Google's reply moderation state (PENDING, APPROVED, REJECTED, or not yet confirmed) after both AI-generated and manually approved replies. HTTP 200 from updateReply is not treated as proof of public approval.
- Adds regression checks for booking urgency, filter hooks, website review feed markup/scripts and Google moderation state handling. Adds the public-reviews Edge Function to backend type-checks and deployment.
- Preserves Android application ID com.washdesk.carwash.v24 and the existing Supabase workspace/owner. The new migration is additive only.

External activation still required: Google Business Profile Basic API Access approval; original Google Business Profile owner OAuth; Cloud Pub/Sub publisher/topic and authenticated push subscription; replacement OPENROUTER_API_KEY in Supabase Edge Function Secrets; and GitHub Pages Source = GitHub Actions. These are not silently activated by code changes. The Android CI currently builds a debug-signed APK; signing-certificate continuity for an in-place update must be verified before replacing the working installation.

## Version 2.10.1 — npm dependency pin and CI repair

- Pins app SDK @supabase/supabase-js to exact 2.119.0 and overrides @supabase/storage-js to exact 2.119.0 to prevent npm resolving the unavailable 2.119.1 tarball seen in the post-merge 2.10.0 build.
- Pins the Google Review API and OAuth callback Edge Function imports to npm:@supabase/supabase-js@2.49.1; the production Google Review API is already active on this version.
- Bumps application version to 2.10.1 / Android versionCode 21001 and refreshes offline cache to v32.
- No new production business-data migration is introduced by this patch. The 2.10.0 AI Growth Studio and daily-run table remain unchanged.

## Version 2.10.1 — Supabase SDK supply-chain pin

- Patch release for 2.10.0 with no new business-table or data migration.
- Pins the application SDK to the exact published @supabase/supabase-js 2.119.0 version rather than a floating caret range. This avoids resolving the unavailable @supabase/storage-js 2.119.1 tarball that caused the 2.10.0 post-merge Android and Windows CI jobs to fail.
- Pins both Google Review Edge Function imports to npm:@supabase/supabase-js@2.49.1, the version successfully bundled and deployed to the production Google Review API. The currently deployed API already runs this version.
- Refreshes the offline shell cache to v32, bumps app version to 2.10.1, and generates Android versionCode 21001.
- All 2.10.0 AI Growth Studio, daily shared draft, real-photo poster, manual Google publishing, warm-glass UI, website enquiry and privacy boundaries are retained.
- No production customer, invoice, inventory, staff, payment, cloud-sync or Workspace Owner data is modified by this release patch.

## Version 2.10.0 — AI Growth Studio and warm liquid-glass UI

- Builds on 2.9.5 without replacing existing ERP modules, the shared cloud workspace or business records.
- Adds a workspace-wide daily AI post run. The first authorised Review Center open each Asia/Kolkata day checks the shared post library and creates only the missing drafts, up to two. A service-only daily-run table prevents paired devices creating duplicate posts.
- Uses the OpenRouter free-model route. The key is stored on the device only and sent for an AI request; it is not copied into shared cloud records or backup files. Free-model availability and daily quotas are provider-controlled.
- AI supports public review reply drafts, Surat/Gujarat keyword suggestions and two distinct daily Google post drafts. Keyword scores are AI relevance estimates, not Google search-volume numbers.
- Adds a 1080 × 1350 branded poster creator that overlays Prime Auto Care branding and the selected keyword on a real photo uploaded by the owner. It does not fabricate customers, vehicles, wash outcomes or before/after photos.
- Daily generation runs only when an authorised device opens the Review Center with a free AI key saved. It does not run while the app is closed. Drafts are not published automatically.
- Google Business Profile post/reply API publishing still depends on Google's API access approval and OAuth. Manual copying and publishing in Google remains available without that approval.
- Adds a warm neutral/gold liquid-glass style to the ERP shell, controls, cards and Growth Studio while retaining the Prime Auto Care black-and-gold identity and existing invoice PDF templates.
- Refreshes the offline app-shell cache to v31 and extends validation for daily run idempotency, AI routes, photo creation and website SEO/enquiry markup.
- Refreshes the public /website/ page. Its WhatsApp enquiry form only prepares a message; it does not reserve a slot or take an advance deposit.

## Version 2.9.2 — number and notification group manager

- Released on 18 November 2026. PR #56 is merged into main; Android and Windows builds plus the source/handover/full-release package passed in [main workflow run #220](https://github.com/zaid404sec/zaid404sec/actions/runs/44240836622).
- Android package ID: `com.washdesk.carwash.v24`. The v24 app installs beside v23 and has separate local storage; preserve v23 and verify shared cloud pairing or backup restore before switching.
- Production Supabase migration `20261118050000_add_message_recipients_sync_merge` is applied. It adds only the `messageRecipients` collection to the existing server merge function; no workspace reset or business-data replacement occurred.

- Added a Number & notification group manager under Offers & WhatsApp. Add, edit and remove named mobile contacts; validate Indian mobile numbers; prevent duplicates; assign one or more groups: Attendance, Expenses, Staff & payroll, Operations, Sales & bills, Inventory and Offers. All contacts is an automatic view of every saved number.
- Added date-scoped Attendance and Business Expense message templates. Personal/household expenses, Salary and Staff Advance entries are excluded from the expense template.
- Recipient data uses the existing local database and cloud-sync collection merge. A matching server migration adds the new collection to the merge function; it does not create, delete or reset business tables.
- WhatsApp remains manual and one-to-one. Select each recipient, review the prepared message, then press Send in WhatsApp. No automatic WhatsApp group posting or silent broadcast is performed.
- Assign only authorised recipients to Attendance or Expenses because those summaries may contain staff names or financial totals. No sample numbers are preloaded; add named contacts in the app.
- Android app ID is com.washdesk.carwash.v24 so this debug build installs alongside v23. It does not migrate v23-only local storage; keep v23 installed and verify cloud pairing or backup restore before switching.

## Version 2.8.4 — date-wise PDF/workbook, weekly sales and dashboard invoice cards

- The Date-wise business report now has separate **Export PDF** and **Export Excel workbook** actions for the selected date. Both formats use the same daily dataset and totals.
- The PDF is an A4 landscape business report. The Excel file contains Daily Summary, Sales Register, Collections, Purchases, Business Expenses, Personal & Household and Staff Advances sheets.
- The date-wise report filters all records to the selected business date and separates personal/household expenses and staff advances from business operating expenses.
- Replaced the dashboard **Monthly sales trend** with a selectable **Weekly sales trend**. Choose an ISO week to see seven daily bars (Monday–Sunday), daily invoice counts, values and the week total. Selecting a bar opens that date in the dashboard.
- Reworked dashboard **Recent invoices** from a wide table into responsive, tap-to-open invoice cards showing invoice number, customer, vehicle, date, payment/status, amount and due balance.
- Added regression tests for selected-date data filtering and totals, required PDF/Excel sheets, ISO week boundaries and the new dashboard components.
- Updated Android package ID to `com.washdesk.carwash.v21` because CI still builds debug APKs with an ephemeral signing key. It installs beside v20; it does not automatically inherit v20's local-only app data. Keep v20 installed and verify shared-cloud sync or export/restore a JSON backup before switching.

## Version 2.8.3 — negative payroll recovery and clearer staff statements

- Monthly payroll now subtracts the **full outstanding staff advance** when calculating Net Payable. If advances are greater than salary earned, the row shows the negative amount in red and labels it **Recovery due** instead of showing ₹0.
- The summary separates positive **Salary payable this month** from **Staff recovery due**, so staff debt is not incorrectly presented as salary owed by the business.
- Salary settlement remains protected: the advance amount that can be adjusted against salary is still capped at the available salary balance. A negative recovery balance does not automatically create an extra deduction or payment.
- The individual statement dialog, PDF and Excel identify the selected employee and date range. The employee name appears in each export filename, in the statement summary and in the export confirmation.
- Added a regression test for ₹2,500 outstanding advances against ₹1,000 earned salary: the expected net payable is **−₹1,500**, while the maximum salary adjustment remains ₹1,000.
- Android application ID changes to `com.washdesk.carwash.v20` because CI produces debug APKs without a persistent release-signing key. It installs beside v19 and does not automatically inherit v19's local-only records. Keep v19 installed and confirm shared-cloud sync or export/restore a JSON backup before switching.

## Version 2.8.2 — individual reports, invoice and reminder improvements

- Each employee has a separate statement export (PDF and Excel) for a selected date range. Statements include attendance, recorded daily working hours, salary accrual, absences, salary payments, advance adjustments, advances issued, remaining advances, deductions and final balance. Negative balances remain negative.
- Daily attendance supports optional hours-worked entry. Older attendance records without hours are shown as “Not recorded”.
- Business reports include a date-wise export for one selected date and the existing full-month workbook. The date-wise dashboard shows sales, invoice count, purchases, operating expenses, collections, invoice balances, staff payments and advances.
- Dashboard analytics show every date in the selected month, daily invoice counts and ₹ sales; selecting a daily bar opens that date in the business overview.
- Original gold-and-black invoice remains the default. Three professional PDF colour alternatives are selectable in Business Settings. The invoice theme initialisation error is corrected.
- Daily reminder defaults to 7:50 AM Asia/Kolkata, checks notification permissions, prevents duplicate reminder IDs, displays the next scheduled time, includes a test-notification action and re-synchronises the native schedule when the app starts. Physical reboot delivery still requires a handset test.
- Android package ID changes from v18 to v19 because CI builds debug APKs without a persistent release signing key. The new APK installs beside v18 and does not overwrite the existing app's local data. Keep v18 installed; verify cloud pairing or export/restore a JSON backup before switching.

# WashDesk — Car Wash Business Manager

## Version 2.8.0 — reporting, household ledger and customer reviews

- Dashboard date selector for historical daily sales, outstanding invoices, collections and vehicle counts.
- Staff advance report with staff/month filters and issued, adjusted and outstanding totals.
- Founder and Owner Operator roles.
- Personal / Household expense heads for Vehicle Petrol, Vehicle CNG, Vehicle Diesel, House Light Bill and House Maintenance (Building), with account/person suggestions. These are excluded from business operating expenses and business surplus.
- Google review link in settings, dashboard sharing actions and a review link on invoice PDFs. Invitations request honest, optional feedback.
- Personal expenses are exported to a separate Excel worksheet.
- Android app ID v18 is retained for an in-place update; no new cloud SQL table is required.

A mobile-friendly, installable app tailored to a car washing centre.

## Included
- Customer and vehicle register: contact details, vehicle class, registration number and visit history.
- Service catalogue with standard, private-car, taxi, commercial-vehicle and SUV rates.
- Invoice builder with multiple line items, line and invoice discounts, configured GST rates, financial-year invoice numbering, partial payments and balances.
- Invoice preview, locally generated styled PDF export, native Android save to Downloads, and PDF sharing through the Android share sheet (including WhatsApp).
- Inventory register, low-stock alerts, purchase entries, weighted-average purchase cost and stock adjustments.
- Optional one-consumable-per-service recipe for automatic stock deduction when a service is invoiced.
- Expense register, staff directory, invoice staff assignment and monthly management summaries.
- JSON backup/restore and invoice CSV export.
- Service-worker caching for the app shell and install-to-home-screen support.

## Version 2.6.4 Android share-sheet repair and migration

- **WhatsApp group offers:** The Android screen now uses the native share sheet instead of relying on `navigator.share()` inside the WebView. Text-only offers use the Capacitor Share plugin. Offers with a promotional image use the existing native FileSharer plugin and include the offer message as the caption. Browser and Windows fallbacks remain available.
- **Android install:** Version 2.6.4 uses package ID `com.washdesk.carwash.v17` so it installs beside v16 without replacing the existing app or deleting its local data. Before switching, export a full JSON backup from v16 and confirm cloud sync has completed. Pair v17 with the same cloud workspace or restore the backup, then verify customer, invoice, staff and inventory records before removing v16.
- **Windows:** The 2.6.4 EXE retains the existing WashDesk user-data folder and can be installed over the previous Windows version.

## Version 2.6.3 repair release and migration

- **Android:** Version 2.6.3 uses application ID `com.washdesk.carwash.v16` and installs beside v15, preserving the previous app and its local data. Keep v15 until v16 has been paired with the same Prime Auto Care cloud workspace and all records have been checked. If cloud sync is not configured, export a JSON backup from v15 and restore it in v16.
- **Staff advances:** The advance register now has Edit and Delete actions. Edits update the linked cash-ledger entry too. Advances already adjusted against salary can be edited only without changing the staff member or reducing the amount below the adjusted total; they cannot be deleted until the salary adjustment is reversed.
- **WhatsApp group link:** Business Settings saves the URL from its input, the Offers screen displays the saved URL with a copy action, and customer invitations open WhatsApp through Android's external app launcher instead of navigating the app WebView. Windows opens external links in the system browser.
- **Windows:** Install the 2.6.3 EXE over the existing Prime Auto Care installation. The Electron user-data folder remains the same.

## Version 2.1.2 stability release and migration

- **Android:** The 2.1.2 stability APK uses application ID `com.washdesk.carwash.v5` so it can install beside the existing v4 app without risking its local data or requiring the old debug-signing key. Keep the existing app installed. Export a backup from it first. Install the new APK, open Shared Cloud Database, and pair with the same private workspace pairing code. If the old app shows **Connected · all devices synced**, the new app will pull the central cloud records; do not import the same backup again unless cloud data is missing. Use the new app for new bills after confirming the records are present.
- **Windows:** Install the updated EXE over the existing Prime Auto Care app. The Electron user-data folder remains the same.
- **Cloud sync:** The same Supabase workspace, one-time pairing code and server-side merge are retained. Do not disconnect Supabase. Remote snapshots are deferred on every active business module, open form and modal (not just New Bill), then applied after deliberate module navigation. Same-screen rerenders preserve scroll, navigation starts at the top, and cloud updates do not force a page reload or dismiss Android Gboard. Realtime is the primary update path; 30-second reconciliation is a recovery fallback. Online shared invoice numbers are reserved centrally before local stock is deducted.

## Version 1.1.0 migration and updates

- **Windows:** Install the new EXE over the existing WashDesk installation in the same folder. Electron stores browser data separately from the installer files; keep a JSON backup before updating.
- **Android:** This build uses a new application ID because the old debug-signing private key is not available in the build environment. It installs beside the previous app so the old records remain untouched. Export a backup from the old app, install **WashDesk Updated**, then use Business Settings → Restore backup once. Do not uninstall the old app until the restored records are checked.
- **Cloud sync:** One Supabase workspace is shared by all paired Android phones and Windows computers. The app has no hard-coded four-device cap; each authorised device joins using the same private pairing code. Enable Supabase Anonymous Sign-Ins once, run `cloud-sync-setup.sql` once in the project's SQL Editor, copy the 64-character pairing code returned by the final SQL query, then enter that same code once on every device. No email link, OTP or custom SMTP is used. Each device receives its own persistent authenticated session and joins the same workspace. Database writes are serialized and merged by record ID, PostgreSQL Realtime pushes committed updates to paired devices, a 30-second safety reconciliation recovers missed socket events, and local changes are merged/pushed after reconnecting from offline mode. Keep the pairing code private; anyone who has it can add a device.

## Important limitations — read before using live business data
Business records are stored locally first and can be synchronized to the shared Supabase workspace once the one-time database setup and device pairing are completed. The app does not provide detailed per-staff permissions or a complete double-entry accounting ledger, bank reconciliation, statutory audited Profit & Loss / Balance Sheet, GST return filing, IRN e-invoice generation, e-way bills, payroll compliance, supplier ledgers or AMC/prepaid wash-pass redemption. Use Export Backup regularly as an independent backup even after cloud sync is active. Do not use a shared/public device for live customer data.

WhatsApp sharing is user-initiated. The app cannot silently send a message through a personal WhatsApp account. Fully automated outbound delivery needs the official WhatsApp Business Platform, Meta business setup, approved templates where applicable, and securely stored server-side credentials.

GST registration, SAC/HSN codes, tax rates, place of supply, reverse-charge treatment and invoice particulars must be confirmed by the business's chartered accountant. This starter app is not a tax/accounting certification and does not replace TallyPrime.

## Shared cloud setup (one time per Supabase project)

1. Open the Supabase dashboard for your project and enable **Authentication → Sign In / Providers → Anonymous Sign-Ins**. No email provider or SMTP setup is required for this app's device pairing.
2. Open **SQL Editor**, paste/run the complete `cloud-sync-setup.sql` file once. The final query returns a 64-character random pairing code. Keep it private and save it somewhere secure.
3. On the first phone, import the old WashDesk backup if migrating existing local records, then open **Business settings → Shared Cloud Database** and pair using the code.
4. Enter the same pairing code once on every other authorised phone and Windows computer. Do not import the old backup again on those devices.
5. Confirm each device shows `Connected · live sync active on all paired devices`. Test by adding a harmless test customer on one device and confirming it appears on another, then remove the test customer.

Anonymous Supabase sessions are stored separately per device. If an app is uninstalled or its data is cleared, that device must be paired again using the saved code. Existing devices remain connected if one device is removed. The pairing code grants permission to join the business workspace; keep it private. Supabase Realtime is the primary low-latency channel and the app also performs a periodic reconciliation to recover updates missed while a device sleeps or briefly loses connectivity.

## Run locally
Serve this folder over localhost or HTTPS (service workers do not run from a plain file URL):

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

## GitHub Pages
The repository workflow at `.github/workflows/pages.yml` deploys the contents of this folder. In GitHub, open **Settings → Pages → Build and deployment → Source**, select **GitHub Actions**, then check the Actions tab for the deployment result. When the workflow succeeds, the site will be available at the Pages URL shown in the deployment output.

Open the published HTTPS site on your Android phone and choose **Install app** or **Add to Home screen** in the browser. Each browser/device has its own local records; export and restore a backup when moving devices.


## Version 2.3.0 payroll calculation and safe Android install

- **Staff payroll:** The monthly payroll calculator uses the actual calendar-day count (28/29/30/31), subtracts one daily rate for every saved Absent day, then shows earned salary, salary already paid/adjusted, open staff advances and net payable. Unmarked dates are not counted as absent.
- **Advance handling:** Open advances appear as a proposed deduction in net payable. Saving a salary settlement confirms the adjustment and updates the advance register so the same advance is not deducted twice.
- **Android:** The 2.3.0 APK uses application ID `com.washdesk.carwash.v7`, allowing it to install beside the existing v6 app without replacing its local data or depending on the previous debug-signing key. After installing, connect it to the same Prime Auto Care shared cloud workspace using the existing pairing code. Do not import the same old backup again when the cloud workspace already contains the correct records.
- **Windows:** Install the 2.3.0 setup over the existing Windows app; its Electron user-data folder remains unchanged.


## Version 2.4.0 — staff controls, shift schedules and Prime Auto Care branding

- **Staff removal:** Removing an employee also removes that employee's daily attendance rows; old salary and advance entries remain in the financial audit history.
- **Individual attendance:** Each employee has an independent Present / Absent selector. Blank rows are left unchanged, Present can replace an earlier Absent entry, and a mistaken status can be cleared. Payroll uses the latest saved status for each date.
- **Shift timing:** Each employee has a separate schedule. The default is an 11-hour shift: 8:00 AM to 7:00 PM. Examples: 9:00 AM to 8:00 PM and 10:00 AM to 9:00 PM. The manager can change the start time and duration per employee.
- **Manager-only timing edits:** Shift changes require a 6-digit Manager PIN. The PIN is stored as a salted SHA-256 hash in shared settings and syncs to paired devices. Set it before staff use the app.
- **Branding:** Use the supplied Prime Auto Care wordmark for Android launcher / system launch icon, Windows installer and window icon, and PWA icons.
- **Responsive layout:** Attendance rows are easier to use on phones, payroll stays in a controlled horizontal scroll region, and laptop spacing is tuned for medium and wide screens.
- **Android:** This release uses application ID `com.washdesk.carwash.v8` so it installs beside v7 rather than overwriting its local app data.


## Version 2.5.1 audit fixes

- **Android launcher:** Adaptive icons now reference the generated Prime Auto Care foreground from the mipmap resource, instead of Capacitor's default drawable vector. Both standard and round launcher icons use the branded foreground.
- **Safe install:** Android application ID is now `com.washdesk.carwash.v10` because CI debug APKs are signed with an ephemeral key. This installs alongside v9 and preserves its local data. Keep the old app until the new one is paired and checked.
- **Cloud merge:** Staff attendance is explicitly included in the server-side per-record merge so devices updating different staff/date rows do not replace the entire attendance array.
- **Invoice numbers:** Paired online devices reserve numbers from the atomic PostgreSQL daily counter; a counter failure now blocks bill saving rather than guessing a local sequential number. Paired offline devices receive a visibly provisional `OFF` reference with a unique suffix. Online sequential numbering resumes when connected.
- **Device pairing:** There is no app-enforced four-device limit. Six concurrent mobile sessions are the intended target, but an actual six-device load test still must be run on the real devices and Supabase project.


## Version 2.5.2 — stability, branding and shared stock ledger

- **Android launcher:** Standard and round adaptive icons reference the branded Prime Auto Care foreground PNG from density-specific mipmap resources. The previous Capacitor template Android robot vector is not used. The logo is cropped and scaled to remain legible in launcher masks.
- **PWA and Windows branding:** The same cropped Prime Auto Care mark is generated for 192/512 PWA icons, Windows ICO, splash screen, Electron window and installer icon.
- **Safe install:** Android application ID is `com.washdesk.carwash.v11` because CI debug APKs use an ephemeral signing key. It installs beside the prior v9/v10 apps and does not read their Android local storage. Keep prior apps until the new app is paired and the cloud records are confirmed. The Windows installer keeps the existing Electron user-data folder.
- **Stability:** Remote workspace snapshots are deferred on all active business modules, open forms and modals. They are reconciled when the user navigates away. Same-screen rerenders preserve scroll; intentional module navigation starts at the top. The cashier input and Android keyboard are protected from background cloud renders. No forced page reload is used.
- **Local persistence:** Every normal save stops if local storage fails. The save handler restores the last persisted database snapshot. Invoice creation, cancellation, invoice edits, purchases and manual stock adjustments also have explicit rollback paths when the local write fails.
- **Stock movements:** Each invoice sale, invoice cancellation, invoice item edit, stock purchase and manual stock adjustment creates a uniquely identified stock movement. Current stock is derived from the opening balance plus all movement deltas; stale absolute product quantities are not the shared stock source.
- **Server validation:** The existing locked PostgreSQL workspace transaction combines stock movements from all devices and rejects any combined movement set that would make shared stock negative. The rejected payload remains saved locally on its source device and is shown as a stock conflict; correct the pending invoice/adjustment on that source device and tap Sync now.
- **Attendance:** Staff attendance is included in the SQL and client record merge so changes for different employees/dates are not lost by replacing the entire attendance array.
- **Invoice numbering:** Paired online devices reserve numbers using the atomic per-workspace/per-day PostgreSQL counter. If the shared counter fails, an online bill is not saved with a guessed local sequential number. Paired offline bills receive a visible provisional `OFF` reference with a unique suffix; this is deliberately not presented as a shared sequential number. Sequential numbering resumes when the device is online and the shared counter is available.
- **SQL version preflight:** Before a 2.5.2 client can write shared data or reserve an online invoice number, it calls the read-only `washdesk_get_stock_ledger_version` RPC. The SQL migration publishes version 1 only after the merge, invoice-counter and Realtime functions are defined and existing products have been seeded as opening stock. If the SQL update is missing or incomplete, the app blocks shared writes rather than sending new stock data to an old function.
- **Existing data migration:** The complete updated `cloud-sync-setup.sql` must be run once in the existing Supabase SQL Editor. It keeps the existing workspace and pairing code, sets each existing product's current cloud quantity as its opening balance, preserves existing stock movements if present, and does not deduct historical invoices a second time. Re-running the script is designed to be safe.
- **Device count:** There is no hard-coded four-device cap; the app supports pairing additional authorised phones/computers to the same workspace. CI does not prove a six-device physical load test. Simultaneous billing, inventory and sync must still be tested on all actual devices before relying on the six-device setup for live operations.

### Safe upgrade order for 2.5.2

1. On every currently installed version, reconnect each phone/laptop to the internet and confirm that it shows **Connected · all devices synced**. Resolve any pending cloud errors first.
2. Export a full backup from the current app and keep it outside the app. Since Android v11 installs separately, it cannot read v9/v10 local storage. Unsynced records on the old app will not automatically appear in v11.
3. Close the old app on every phone and computer. Do not leave v9/v10 clients running during the SQL migration.
4. In the existing Supabase project, run the **complete updated** `cloud-sync-setup.sql` once. Keep the existing pairing code private; the final query returns the same workspace pairing code.
5. Install Android 2.5.2 (v11) and the Windows 2.5.2 installer. Update every paired device to the same release before resuming shared billing or inventory work. Pair the new Android installations using the existing code; do not import the same backup on every device.
6. Confirm customer, invoice, attendance, inventory and payment records on the new installations. Test a harmless record from one device and verify it appears on the others. Keep the old app installations until these checks are complete.

### Messaging deliberately deferred to a later phase

The existing **Offers & WhatsApp → Share by WhatsApp** action remains available and opens the Android share menu for the user's existing WhatsApp account. The user chooses the destination and presses Send.

The following are planned, not implemented or enabled in 2.5.2: official WhatsApp Business Cloud API automatic bulk delivery; scheduled morning opening announcements; automatic invoice messages and PDF delivery; SMS gateway automation; and voice announcements. These require later provider onboarding, consent/templates and server-side credentials as applicable. No unofficial WhatsApp automation or silent personal-account sending is used in this release.


## Version 2.5.3 — WhatsApp Business share workflow

- Offers & WhatsApp now lets staff select opted-in customers, select all eligible contacts or clear the selection, compose one campaign message and optionally attach a promotional image.
- One Android share action opens the system share sheet; choose WhatsApp Business, then select the same intended recipients in WhatsApp and manually send. The app does not send automatically or bypass WhatsApp recipient controls.
- Existing invoice PDF sharing already prepares the customer-specific invoice message and PDF for the share sheet. The operator reviews the destination and sends.
- Official WhatsApp Cloud API automation, unattended bulk delivery, delivery receipts, scheduled opening announcements, SMS and voice automation remain future integrations. WhatsApp Business app activation alone does not provide Cloud API credentials or webhook access.
- No WhatsApp OTP, access token or Meta secret is stored in the app or repository.

## Version 2.5.4 — invoice share handoff and opening reminders

- **Customer-specific invoice handoff:** after a bill is safely saved, Android opens the system share sheet with the generated PDF attached and a prefilled customer-specific message containing invoice number, date, amount, paid balance and vehicle. The share title identifies the customer and saved mobile number so the operator can choose the correct WhatsApp Business chat. The invoice remains saved if the operator cancels the share. A saved customer mobile number is required for automatic share-sheet opening; otherwise use the invoice's Share PDF / WhatsApp action manually.
- **Daily opening reminder:** configure opening hours, business closing time, and a local reminder time in Business settings. Android schedules a repeating on-device notification. Tapping it opens Offers & WhatsApp with the opening message prepared. Each phone schedules its own reminder and must grant Android notification permission. This is a reminder, not an unattended message.
- **Manual SMS share:** the opening announcement can be passed to the Android share sheet; choose an SMS app and send manually.
- **Voice preview:** the announcement can be spoken on the current device using its speech engine. This is a local preview, not an automated phone call or voice message to customers.
- **WhatsApp Cloud API, automatic bulk delivery, delivery receipts, SMS gateway delivery and automated voice calls** remain pending provider onboarding and server credentials. The WhatsApp Business app registration by itself does not enable Cloud API sending.
- **Install:** Android application ID is `com.washdesk.carwash.v12`, keeping the prior v11 app installed separately. The Prime Auto Care launcher logo and Windows branding assets remain part of the build.


## Version 2.6.0 — queued WhatsApp, SMS and voice automation

### What the app adds

- **WhatsApp Cloud API:** recipient selection, consent checks, campaign scheduling, optional image media (requires an approved image-header template), customer-specific invoice PDF attachment, and delivery-status tracking through Meta webhooks.
- **SMS gateway:** queued and scheduled individual messages through Exotel's India SMS API using the exact registered DLT entity, sender header and template.
- **Automated voice calls:** queued outbound calls through Exotel using an approved 140/160 series caller ID, registered DLT voice script and an Exotel Flow URL. The Flow must read the call `CustomField` (Passthru) and speak the script. The current integration limits the rendered script to 120 characters.
- **Daily opening announcement:** a server-side schedule can enqueue WhatsApp, SMS and/or voice messages at the configured Asia/Kolkata time even when all phones are closed. It sends only to customers with consent for the selected channel.
- **Invoice automation:** after local invoice save, the app queues a PDF and customer-specific message for WhatsApp and/or an approved SMS invoice message, provided the customer has enabled the corresponding service-notification permission. If the provider is not configured, the app keeps the saved invoice and falls back to manual PDF sharing.
- **Queue and history:** jobs are queued centrally with per-recipient idempotency keys, retry limits, provider IDs and status events. The worker processes up to 25 jobs per minute and webhooks update accepted/sent/delivered/read/failed state.
- **Opt-out:** incoming WhatsApp and SMS STOP/UNSUBSCRIBE messages turn off that channel's marketing and service permissions in the shared customer record. An Exotel voice flow can also pass a digit-9 opt-out event to the callback.
- **Secrets:** Meta and Exotel access tokens, Supabase service credentials and worker secrets are read only by server-side Supabase Edge Functions. They are not included in the app bundle or Android APK.

### Critical distinction: WhatsApp Business app vs Cloud API

Having installed and registered the WhatsApp Business mobile app does **not** automatically activate the official WhatsApp Cloud API. Unattended sending requires the phone number to be onboarded in a Meta WhatsApp Business Account and a Cloud API Phone Number ID, WABA, access token, App Secret, webhook verification token and approved message templates. The API sender must be active and able to send from that number. Do not paste a Meta access token or OTP into the app, a GitHub issue or this chat.

### Provider onboarding required before unattended delivery

**1. Meta WhatsApp Cloud API**

- In Meta Business Portfolio / WhatsApp Manager, onboard the Prime Auto Care number for the Cloud API and verify that it is an API phone number (not only an app-only registration).
- Create a Meta app and a system-user access token with WhatsApp messaging permissions; keep the token server-side.
- Obtain the WABA ID and Phone Number ID.
- Create and receive approval for these templates (template names are configurable in the app):
  - Marketing text: `prime_auto_care_offer`, body variables `{{1}}` customer name and `{{2}}` approved campaign text.
  - Marketing image header: a separate image-header template name entered as the **Approved marketing image template**.
  - Invoice utility template: `prime_auto_care_invoice`, with a document header and seven body variables (customer, invoice number, date, total, paid, balance, vehicle).
  - Opening announcement template: `prime_auto_care_opening`, with five body variables (customer, business, opening time, closing time, location).
- In Meta Webhooks, set the callback URL to `https://YOUR_PROJECT_REF.supabase.co/functions/v1/communication-webhook?provider=whatsapp`, use the same `META_WEBHOOK_VERIFY_TOKEN` as the verification token, and subscribe to the `messages` field so delivery statuses and inbound STOP replies reach the app.

**2. Exotel SMS and voice**

- Open an Exotel account for India and obtain its API Key, API Token and Account SID.
- Register Prime Auto Care as a Principal Entity on the DLT platform. Obtain the Entity/PE ID, approved sender header and separate approved promotional and service/invoice content-template IDs. Enter the exact approved template text; the app substitutes only the named variables.
- For voice, arrange the DLT-registered voice script/template and an Exotel Flow/voice app that reads the call's `CustomField` (Passthru) and plays the registered script. The current call payload is limited to 120 characters.
- Commercial voice calls must use a caller ID/CLI actually allocated and approved to the business in the applicable 140/160 series; the app's format check is not proof that Exotel has allocated or approved it.
- Configure Exotel delivery-status callbacks to the webhook URL generated by the queue. Configure the Exotel inbound SMS/opt-out callback to `https://YOUR_PROJECT_REF.supabase.co/functions/v1/communication-webhook?provider=exotel&token=YOUR_EXOTEL_WEBHOOK_TOKEN`; the handler expects inbound `From` and `Body` fields for STOP processing.
- Obtain the customer's explicit channel-specific permission before marketing SMS or calls. Do not tick a consent box unless the customer really agreed.

**3. Add server secrets in Supabase**

Deploy the Supabase functions first (next section), then open **Supabase Dashboard → Project Settings → Edge Functions → Secrets** and add these values:

| Secret name | Value/source |
|---|---|
| `META_ACCESS_TOKEN` | Meta system-user / Cloud API access token |
| `META_APP_SECRET` | Meta app secret used to verify webhook signatures |
| `META_WEBHOOK_VERIFY_TOKEN` | A random verification phrase you create; also enter it in Meta Webhooks |
| `META_GRAPH_API_VERSION` | Current Graph API version enabled for your Meta app, e.g. `vXX.0` |
| `EXOTEL_API_KEY` | Exotel dashboard |
| `EXOTEL_API_TOKEN` | Exotel dashboard |
| `EXOTEL_WEBHOOK_TOKEN` | A long random secret used to authenticate Exotel callbacks |
| `PAC_WORKER_SECRET` | A long random secret; use the exact same value in Supabase Vault for the cron job |
| `PAC_CRON_SETUP_COMPLETE` | Set to `true` only after the one-minute Vault/pg_cron schedule is installed and verified |

Supabase supplies `SUPABASE_URL` and its service credentials to Edge Functions. The function also accepts the newer Supabase secret-key environment format if your project uses it. Do not put any of these values in `index.html`, `package.json`, the APK or the Windows EXE.

**4. Deploy the database migration and Edge Functions**

The repository includes `supabase/migrations/20261112000100_communications_automation.sql`, `supabase/functions/communication-api`, `communication-worker` and `communication-webhook`.

In GitHub, add these repository Actions secrets (not app environment variables):
- `SUPABASE_ACCESS_TOKEN` — a personal access token for the Supabase CLI.
- `SUPABASE_PROJECT_REF` — your existing project reference (the project URL is already configured in the app).
- `SUPABASE_DB_PASSWORD` — the project's database password.

Then open **GitHub → Actions → Deploy Prime Auto Care communications backend → Run workflow**. The workflow links to your existing Supabase project, runs `supabase db push`, and deploys the three Edge Functions. Check the workflow result before configuring the cron.

**5. Enable the one-minute server queue**

- After deployment, add the Supabase Vault entries `pac_project_url` and `pac_worker_secret`. The latter must be exactly the same random value as `PAC_WORKER_SECRET` in Edge Function Secrets.
- Run `communications-cron-setup.sql` once in the existing Supabase SQL Editor. It schedules `communication-worker` every minute through Supabase `pg_cron` and `pg_net`.
- Verify the row exists in `cron.job` and the function logs show successful worker invocations.
- Only then set `PAC_CRON_SETUP_COMPLETE=true` in Edge Function Secrets and redeploy/update the functions if needed. Until this is set, the app intentionally refuses to queue unattended sends.
- In the app, open **Offers & Messaging → Provider and automation setup**, save the non-secret Meta/Exotel/DLT IDs and templates, then use the status panel. Missing provider prerequisites are shown there.

### First live test

1. Add a test customer whose phone you control.
2. Capture and save that customer's explicit WhatsApp, SMS and/or voice consent.
3. Test a single WhatsApp template message first, then an invoice PDF, one DLT SMS and one voice call.
4. Check provider job IDs, delivery callback events and opt-out behavior before selecting more customers.
5. Confirm the daily opening schedule only after the test channels show ready.

### Delivery guarantees and remaining provider work

The queue is **at-least-once**, not a bank-style exactly-once transport: if a provider accepts a request but the connection drops before the worker receives the provider ID, a retry can cause a duplicate. Per-recipient idempotency prevents duplicate queue rows when users click twice, but it cannot make an external provider API transaction atomic with Supabase. Check the job history and test with one recipient before large campaigns.

Meta template approval, number/API onboarding, Exotel account activation, DLT registration, actual sender/caller-ID allocation, Exotel Flow authoring and Supabase secrets/cron deployment are external account steps. The APK contains the integration and setup controls, but unattended delivery is **not live until every required provider and server step above has been completed successfully**. Manual WhatsApp share, local daily reminder and on-device voice preview remain available independently.

 
## Version 2.6.1 — free WhatsApp workflow

- Free marketing delivery uses WhatsApp Business's built-in Broadcast Lists. The app selects only customers with explicit WhatsApp marketing consent, exports their contacts as a VCF file, and copies the campaign text. Import the VCF into Android Contacts and create a reusable Broadcast List in WhatsApp Business. WhatsApp sends one-to-many messages when the operator opens the saved list and presses Send.
- Broadcast recipients must save the Prime Auto Care WhatsApp Business number in their own phone contacts. Each list is limited to 256 contacts; use multiple lists for a larger audience. WhatsApp may impose monthly broadcast limits in some markets.
- **No automatic sends in free mode:** the app does not queue paid WhatsApp Cloud API, SMS gateway or voice campaigns. Those controls are hidden/disabled in the free Offers workflow. This avoids surprise charges.
- Daily opening reminder defaults to 7:00 AM and is stored locally on each phone. Android notification permission is required; tapping the reminder opens the prepared announcement. It does not send by itself.
- After an invoice is safely saved, the PDF is saved to Downloads / Prime Auto Care and the app opens the customer's direct WhatsApp chat using the saved mobile number and a prefilled message. The operator attaches the saved PDF and presses Send manually. The invoice is not sent automatically.
- Android uses app ID `com.washdesk.carwash.v14` so the new build can install beside v13. Previous app data is retained in the older installation until the new build is connected and checked.
- Paid WhatsApp Cloud API, SMS gateway, scheduled campaigns and outbound voice remain available only as future integrations after explicit cost approval and provider configuration.

 
## Version 2.6.2 — existing WhatsApp group and SIM SMS

- Replace the Broadcast List workflow with a group-post workflow. Compose the offer, optionally attach an image, and share it through Android's share menu. The operator chooses the existing Prime Auto Care WhatsApp group and presses Send. The app cannot preselect a group or send without that final action.
- WhatsApp groups support up to 1,024 members. Existing group members receive group posts without having to save the business number. This is not subject to the 256-contact Broadcast List cap.
- Business Settings stores the existing group invite link. The Customer profile offers **Invite to Prime Auto Care Group** when the saved group link exists and WhatsApp consent is recorded. It opens a one-to-one chat with a prefilled invitation; the customer must join or a group admin must add them manually. The app does not silently add people to a group.
- The invite link is sensitive: anyone who obtains it may be able to request to join, and it can be forwarded. Reset it in WhatsApp if it is shared unintentionally.
- Customer profiles provide a service thank-you SMS action and invoice details provide an invoice SMS action. Both require the customer's service-SMS consent and open the Android SIM SMS composer using the saved phone number and a prefilled message. The operator reviews and presses Send. The app does not hold SMS permissions or silently dispatch messages.
- SIM SMS has no gateway subscription, but the mobile operator may charge according to the SIM plan / SMS pack. This is not a universally free SMS service. For bulk/business A2P campaigns, check applicable TRAI DLT registration, sender header, content-template and consent requirements before sending.
- Android package ID is `com.washdesk.carwash.v15` (version 2.6.2), so this release installs separately from v14 until the new app is checked and paired. Offline cache is v18.


## Version 2.9.1 — Google Review AI Center and Pub/Sub instant alerts

- Added a mobile-first Prime Auto Care one-page website at `website/`. The public website is served by Supabase at `https://jkjudmkqaebrgllemris.supabase.co/functions/v1/prime-auto-care-site/`; the public booking page is `https://jkjudmkqaebrgllemris.supabase.co/functions/v1/prime-auto-care-booking`. GitHub Pages auto-deployment is disabled. Add the Supabase website URL to the Google Business Profile website field.
- Added a Google Review Center with review metrics/inbox, manual sync, neutral WhatsApp invitations, invoice PDF QR and printable A5 counter QR.
- Added three server-side Gemini levels: Level 1 grounded review chatbot, Level 2 per-review analysis and reply drafts, and Level 3 multi-agent Business Growth Copilot.
- Public Google replies remain owner-approved; AI cannot publish automatically.
- Added authenticated OAuth, encrypted token storage, review API, an additive database migration, a four-hour catch-up worker and a Pub/Sub push webhook that verifies the OIDC identity, deduplicates events and triggers an immediate sync.
- Added an owner-only **Enable instant review alerts** action with alert status and last-event timestamp.
- Android uses package ID `com.washdesk.carwash.v23`, so it can be installed alongside v21 and v22 during verification.
- Website and review integrations remain staged until GitHub Pages is enabled, the site is listed on the Business Profile, Google approves Basic API Access, and the owner configures Google OAuth, Gemini and Pub/Sub secrets.

## Version 2.8.1 reporting and payroll correction

- Negative staff net-payable balances remain visible; salary payments are blocked when no positive salary balance is due.
- Taxi is included in four-wheelers; commercial vehicles are counted separately.
- The daily sales trend labels each date with its rupee amount.
- Invoice PDFs rotate through four Prime Auto Care color themes.
- Monthly Excel exports include sales, daily summary, purchases, operating expenses, personal/household expenses, personal account totals, staff salary and staff advances.
- Android application ID remains `com.washdesk.carwash.v18` to support in-place updates.

## Prime Auto Care 2.15.0 — stability and workflow release

Release notes and the full source map are in [docs/RELEASE_2.15.0_STABILITY_FEATURES.md](docs/RELEASE_2.15.0_STABILITY_FEATURES.md).

Highlights: reduced full-payload sync churn; multi-staff invoice assignment; vehicle model field; paid/pending invoice filters and today's totals; vehicle-level 4+1 loyalty; public booking receipt modal and duplicate-pending guard; booking-to-invoice completion; staff check-in/lunch/check-out/overtime/bonus and advanced PDF statements.

**External setup still required:** guaranteed notifications while the app is fully closed require Firebase Cloud Messaging and credentials. WhatsApp actions currently prepare a message for the Owner to review and send; they do not silently send or auto-attach the booking PDF. See the release note before describing these external functions as production-ready.

## Prime Auto Care 2.15.1 hotfix

Fixes the Owner-login cloud-sync startup exception `visibilityReconcileListener is not defined` by declaring the listener reference at module scope. The existing Realtime-first sync and metadata-only reconciliation are unchanged. See [the 2.15.1 hotfix note](docs/RELEASE_2.15.1_VISIBILITY_LISTENER_HOTFIX.md).


## Version 2.20.0 — effective-dated payroll, WhatsApp Business routing and account statements

- Staff pay terms now support monthly salary or daily wages with an effective month. A December 2026 rate change is stored in salary history and does not rewrite November payroll.
- Android package ID for 2.20.0 is `com.washdesk.carwash.v39`, a new side-by-side installation so a different CI debug signature cannot block the existing v38 app. Sign in with the same Owner account to restore the existing shared workspace; keep the old installation until data continuity and backup are checked.
- Android customer-message handoff targets WhatsApp Business (`com.whatsapp.w4b`) only. It does not silently fall back to consumer WhatsApp; the sender account on the device must be signed into +91 77779 70261. The destination remains the customer's saved number.
- Invoice and customer outstanding PDFs, plus invoice TXT statements, are saved to the Prime Auto Care Downloads folders. Android opens WhatsApp Business directly on the customer's saved mobile number. The owner attaches the saved file and reviews the message before pressing Send.
- Recording a customer payment now opens a payment-confirmation draft in the customer's WhatsApp Business chat with the updated paid and remaining-balance figures. No message is silently sent. Background delivery uses the separate WhatsApp Cloud API and approved template configuration.
- Closed-app booking push remains dependent on Firebase Android and server credentials; setup instructions remain in `docs/FCM-BOOKING-PUSH-SETUP.md`.


## 2.20.2 install identity warning
The 2.20.2 APK uses `com.washdesk.carwash.v41` so it installs beside the 2.20.1 v40 app. CI APKs are debug-signed; the production keystore was not supplied and an in-place signature-compatible update cannot be guaranteed. Keep v40 installed, sign into the same Owner account in v41 and verify cloud-synced records plus backup before retiring v40. Unsynced offline-only records are not automatically migrated.
