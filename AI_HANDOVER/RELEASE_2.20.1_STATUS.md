# Prime Auto Care / WashDesk 2.20.1 — Final AI Handover Status

Status: **MERGED AND CI VERIFIED**. Pull request #103 was merged on 9 December 2026. The post-merge main-branch build completed successfully on workflow run 48382324963, attempt 2. Physical Owner handset acceptance is still required.

## Release identity
- Version: 2.20.1.
- Android package: com.washdesk.carwash.v40 (side-by-side installation; keep v39/older working apps).
- Repository: https://github.com/zaid404sec/zaid404sec.
- PR #103: https://github.com/zaid404sec/zaid404sec/pull/103 (merged).
- Merge / main commit: `048c6a7b0bac5b804c2ec459e5e608d6b52a9bbf`.
- Successful post-merge workflow: https://github.com/zaid404sec/zaid404sec/actions/runs/48382324963 (run attempt 2).
- All four jobs passed on the successful attempt: Android APK (including native plugin compilation), Windows EXE installer, Google Reviews and Booking Edge Function type-check, source/complete handover/full-release packaging.
- The first main-branch Android attempt hit HTTP 429 from Maven Central while resolving the Kotlin Gradle plugin. Retrying only the failed Android job succeeded; no application-code change was required between attempts.

## Root cause and technical correction
The 2.20.0 Android bridge passed an `intent://...#Intent` Android Intent URI string to Capacitor `AppLauncher.openUrl()` and did not handle a false `completed` result. Capacitor documents Android `openUrl` for a known URL scheme or public package name; its result exposes a `completed` boolean. Sending an Android Intent URI string through that API did not guarantee the target app had launched.

2.20.1 adds `car-wash-erp/android-native/WhatsAppBusinessPlugin.java` and `car-wash-erp/scripts/configure-android-whatsapp.mjs`. The build script places the plugin in the Capacitor app package, registers it in `MainActivity`, adds Android package visibility for `com.whatsapp.w4b`, and creates a private cache-only `FileProvider` configuration.

The JS bridge in `car-wash-erp/src/native-links.js` calls the native `WhatsAppBusiness` plugin on Android. Text uses an explicit `ACTION_VIEW` to the customer's `https://wa.me/{customer}?text=...` URL, with `setPackage("com.whatsapp.w4b")`. PDF sharing uses `ACTION_SEND`, `application/pdf`, a FileProvider content URI, `EXTRA_STREAM`, caption `EXTRA_TEXT`, and the WhatsApp-specific `jid` hint, also explicitly targeting `com.whatsapp.w4b`.

## User-facing actions wired
- New invoice save: after the invoice is saved, generate/save the PDF and call the shared PDF-plus-caption WhatsApp handoff.
- Invoice re-share: uses the same `shareInvoice(invoiceId)` PDF-plus-caption path.
- Customer / vehicle outstanding: generate bill-wise outstanding PDF, save a Downloads copy and pass the PDF plus caption to the native share plugin.
- CRM follow-up and service reminder: open the specific customer's saved mobile number with prepared text in WhatsApp Business.
- Payment confirmation: open the invoice customer's saved number with paid amount and remaining balance.
- Native launch failures return actionable errors rather than a generic success notification. Success is shown only after the native plugin completes its handoff.

## Sender and recipient identity
- WhatsApp Business package: `com.whatsapp.w4b`.
- Business sender account on the Android device: +91 77779 70261.
- Intended recipient: each customer's own saved mobile number. Never default all customer messages to the business sender number.

## Important WhatsApp PDF routing limitation
Text messages use the supported Click-to-Chat link to open the customer's direct chat. PDF handoff uses Android `ACTION_SEND` with a `jid` extra (`number@s.whatsapp.net`) to ask WhatsApp to preselect that conversation. That `jid` hint is undocumented WhatsApp Android behavior; WhatsApp can ignore it for a first-ever conversation and display its recipient picker. Do not promise universal direct attachment routing for a number with no existing chat. There is no public WhatsApp API guarantee that arbitrary PDFs can be preattached to every arbitrary number without user selection.

The message is never auto-sent. The owner must verify the customer chat, attached PDF, and caption, then press Send. A successful app-to-WhatsApp handoff does not prove WhatsApp delivery.

## Owner handset acceptance checklist — still required
1. Keep the old app installed. Install v40 alongside v39; sign into the existing Owner account. Do not reset Supabase or create a new workspace.
2. Confirm WhatsApp Business is installed and signed in as +91 77779 70261.
3. Save an invoice for a consenting test customer with a valid saved mobile number and an existing WhatsApp chat. Check the exact recipient, invoice PDF attachment and bill caption.
4. Open the saved invoice and re-share it. Confirm the same customer and PDF handoff.
5. Open Customers > View > Share outstanding bills. Confirm the correct customer's bill-wise PDF and caption.
6. Open a CRM follow-up and a service reminder. Confirm the correct customer's text draft appears.
7. Record a test payment and confirm the correct invoice customer gets the payment message draft.
8. Send only after verifying the recipient and consent. Report separately any first-time chat where WhatsApp ignores the `jid` hint.

## Previous payroll change remains active
Effective 1 December 2026: Tushar INR 15,000 monthly; Lalo INR 15,000 monthly; Shiv INR 350 daily. Original salary fields were retained so November 2026 payroll remains unchanged. The existing live Owner payroll snapshot and member snapshot were read-back verified. Do not overwrite legacy base salary values; future changes must append effective-dated salary history.

## Other production limits
- Closed-app Firebase push, unattended WhatsApp Cloud API booking alerts and automatic booking email are separate integrations and remain unconfigured until provider credentials, templates/schedules and real-device tests are complete.
- Website planner/booking changes were deployed with 2.20.0 and verified on the production URLs. The 2.20.1 release changes app WhatsApp routing, not public website source.

## Security and future AI update procedure
- Read `AI_HANDOVER/QUICK_REFERENCE_2.20.1.txt`, this status file, `AI_HANDOVER/SAFE_CHANGE_RULES.md`, and `AI_HANDOVER/PROJECT_INDEX.md` before changing anything.
- Work on a feature branch and PR. Preserve customers, vehicles, invoices, payments, stock, expenses, staff, payroll settlements, attendance, advances, bookings, roles and workspace identity. Never reset/reseed production data for a UI/share bug.
- Run the app validator, Android APK, Windows installer, backend type-check and full release packaging. Distribute only artifacts whose manifest checks pass and which belong to a successful workflow for the intended merged commit.
- CI APK is debug-signed unless protected production signing credentials are securely configured. The original production keystore was not supplied and is not in the repository or ZIP.
- SHA-256 is a file integrity fingerprint, not an Android signing key. Never put Owner passwords, workspace pairing codes, Supabase service-role keys, GitHub tokens, Firebase/Meta API credentials, OAuth secrets, worker secrets, keystore files or keystore passwords in source or handover archives.