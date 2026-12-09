# Prime Auto Care / WashDesk 2.20.2 — WhatsApp PDF Provider Collision Hotfix

Status: source changes implemented; automated CI running/pending final result; physical Owner handset acceptance is mandatory before declaring the PDF handoff fixed in production.

## Release identity
- Version: 2.20.2.
- Android application ID: `com.washdesk.carwash.v41` — a new side-by-side package because the production signing keystore was not supplied and CI debug signatures are not guaranteed to match the existing v40 APK.
- PR #104: initial FileProvider hotfix, merged. PR #105: v41 safe-install follow-up (pending).
- Current branch: `fix/2.20.2-v41-safe-side-by-side-install`.
- WhatsApp Business package: `com.whatsapp.w4b`.
- Sender account: +91 77779 70261. Recipient: the selected customer's saved mobile number.

## Evidence from Owner's report
The Owner supplied a screenshot and a 36-second screen recording from the installed 2.20.1 APK. Both the customer outstanding-PDF button and saved-invoice PDF-share button saved the PDF to Downloads but then displayed `WhatsApp Business could not open the PDF share... Could not open the PDF in WhatsApp Business. The app keeps the saved copy in Downloads.` The failure happened on the real Android handset, not just in a CI test.

## Root-cause assessment
The 2.20.1 Android source registered `androidx.core.content.FileProvider` directly for the custom WhatsApp PDF authority. Capacitor's share/camera ecosystem can also register that same FileProvider class under other authorities. Android manifest-merger/provider metadata collisions are a credible cause of a runtime `FileProvider.getUriForFile()` failure. The old 2.20.1 native catch block swallowed the stack/cause and returned only a generic message, so the screenshot alone does not prove which exact native stage threw.

2.20.2 removes this collision risk by registering a dedicated `PrimeAutoCareWhatsAppFileProvider extends androidx.core.content.FileProvider` class with its own manifest declaration, resource mapping and unique authority suffix `.primeautocare.whatsapp.fileprovider`. The native Java share plugin constructs the exact same authority from the installed package name.

To avoid another blind diagnosis, the new native method labels its stages, logs the original exception with `Log.e`, and returns the failure stage plus exception class/message. It also opens the generated content URI itself before handoff and calls `grantUriPermission(com.whatsapp.w4b, uri, FLAG_GRANT_READ_URI_PERMISSION)` before starting WhatsApp Business.

## Actions covered
- Save a new invoice: save bill, generate PDF, save a Downloads copy and open WhatsApp Business PDF + caption.
- Share a saved invoice again: same shared PDF + caption path.
- Customer / vehicle outstanding: generate bill-wise outstanding PDF, save copy and share it to that customer's WhatsApp Business handoff.
- CRM follow-up and service reminder: open the customer's saved number with prepared text.
- Payment confirmation: open the invoice customer's saved number with payment details.

## Compatibility and safety
Version 2.20.2 uses Android package ID `com.washdesk.carwash.v41` and installs beside the existing 2.20.1 v40 application. CI APKs are debug-signed and the original production keystore was not supplied, so an in-place update over v40 is not guaranteed. v41 has separate local app storage. Sign into the same Owner account and verify all cloud-synced records and a fresh backup before retiring v40. Unsynced offline-only records in v40 will not automatically migrate. Never reset Supabase or clear app data.

## Owner handset acceptance required
1. Install 2.20.2 over the existing 2.20.1 v40 app; confirm Owner sign-in and existing cloud/local records remain.
2. Ensure WhatsApp Business is installed and signed in as +91 77779 70261.
3. From Customers > customer details, test Share outstanding bills. Confirm the selected customer's WhatsApp Business PDF share opens with the PDF attached and caption prefilled.
4. From Invoices, test Share on a saved invoice; repeat it a second time.
5. Create a new invoice and confirm Save opens the same PDF+caption flow.
6. Test CRM reminder, CRM follow-up and payment confirmation text actions.
7. Confirm the toast has no native failure and the PDF appears attached in WhatsApp Business. Verify exact recipient before pressing Send. Only use a consenting test customer.
8. If a share still fails, copy the new stage-specific toast and attach an Android logcat entry tagged `PACWhatsAppShare`; the 2.20.2 native handler now exposes the stage rather than swallowing it.

## WhatsApp limitation
The WhatsApp `jid` routing hint is undocumented and may be ignored when the phone has no prior chat with that number. In a first-time chat WhatsApp may show a recipient picker. The user must confirm the recipient and press Send; no message or attachment is auto-sent.

## Previous production data to preserve
December 2026 effective-dated payroll: Tushar INR 15,000 monthly; Lalo INR 15,000 monthly; Shiv INR 350 daily. November 2026 base rates remain unchanged. Preserve all Owner workspace, customers, vehicles, invoices, payments, stock, expenses, staff, payroll, attendance, advances, bookings, roles and review records.

## CI and release verification
- CI must pass: Android APK (including isolated FileProvider), Windows EXE, backend type-check, source zip, AI handover zip and full release package.
- Distribute only artifacts from the latest successful run whose SHA matches the merged main commit.
- CI validates compilation and source structure, not a live WhatsApp conversation. Do not describe PDF sharing as handset-verified until the Owner has completed the test above.
- APK remains debug-signed unless protected production signing credentials are configured. Original production keystore is not supplied.

## Future AI handover
Read this file, `AI_HANDOVER/QUICK_REFERENCE_2.20.2.txt`, `AI_HANDOVER/SAFE_CHANGE_RULES.md`, and `AI_HANDOVER/PROJECT_INDEX.md` first. Never reset the production database to solve a UI or Android intent issue. Never put passwords, Supabase service-role secrets, GitHub tokens, Firebase/Meta credentials, OAuth secrets or keystore files in source/handover archives.

INSTALL IDENTITY AND SIGNING WARNING

Android application ID: com.washdesk.carwash.v41. This is intentionally a new side-by-side package to avoid uninstalling the existing 2.20.1 app (v40) when the CI debug-signing certificate is not guaranteed to match the previous build.

The CI APK is debug-signed. The production keystore was not supplied. Therefore Android cannot be assumed to accept this APK as an in-place update to v40. Keep v40 installed. Install v41 beside it, sign into the same existing Owner account and confirm all cloud-synced records return. v41 has a separate local app-storage sandbox; any offline-only changes that were never synced to the cloud will not automatically migrate. Do not uninstall v40 until you have verified a current backup and all required business records in v41.

Firebase, when configured, must contain an Android client for com.washdesk.carwash.v41.