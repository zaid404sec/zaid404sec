# Prime Auto Care / WashDesk 2.20.1 — AI Handover Status

Status: implementation and CI verification in progress; do not call release complete until the latest workflow passes and an Owner handset tests WhatsApp Business.

## Release identity
- Version: 2.20.1
- Android package: com.washdesk.carwash.v40 (side-by-side installation)
- Branch: fix/2.20.1-whatsapp-business-native-routing
- PR: https://github.com/zaid404sec/zaid404sec/pull/103
- App source root: car-wash-erp/

## Root cause and technical correction
The 2.20.0 Android bridge passed an intent:// Android Intent URI string to Capacitor AppLauncher.openUrl() and failed to check the returned completed flag. AppLauncher expects a URL scheme or package identifier; passing Android intent URI text through it did not prove the target app launched. This could leave the user seeing an apparent success notification while WhatsApp Business did not open.

2.20.1 adds car-wash-erp/android-native/WhatsAppBusinessPlugin.java and scripts/configure-android-whatsapp.mjs. The workflow generates the Java plugin under the Capacitor application package, registers it in MainActivity, adds package visibility for com.whatsapp.w4b, and configures a private cache FileProvider.

The JS bridge in car-wash-erp/src/native-links.js now calls the dedicated WhatsAppBusiness plugin for native Android. Text uses an explicit ACTION_VIEW to the customer's wa.me URL with setPackage(com.whatsapp.w4b). PDF uses ACTION_SEND with application/pdf, a content:// FileProvider URI, EXTRA_STREAM, caption EXTRA_TEXT, and the WhatsApp-specific `jid` hint, with setPackage(com.whatsapp.w4b).

## User-facing actions wired
- Invoice creation automatically calls shareInvoice(invoiceId), after the bill is saved and opened.
- Invoice re-share calls the same shareInvoice(invoiceId) path.
- Customer outstanding statements generate a PDF, save a Downloads copy and pass the PDF + caption to shareWhatsAppFile.
- CRM service reminder and CRM follow-up use openWhatsApp for the saved customer phone.
- Payment confirmation uses the same explicit customer chat opener.
- Errors check the native plugin result and show actionable failure messages rather than reporting success when Android returns incomplete.

## Sender and recipient
- Business sender app package: com.whatsapp.w4b.
- Business sender account: +91 77779 70261.
- Recipient: each customer’s saved number. Never use the business sender number as the default destination.

## Important WhatsApp limitation
Click-to-Chat provides a direct chat route for text messages. PDF attachment handoff uses an undocumented WhatsApp Android `jid` extra to preselect an existing conversation. WhatsApp may ignore the hint when no existing conversation exists and show its recipient picker. This cannot be guaranteed for first-ever chats via a public WhatsApp interface. The owner must verify the target and press Send. No automatic sending is implemented.

## Validation and release gate
- Updated validator covers the native WhatsApp bridge, file provider, invoice creation/repeat-share and outstanding paths.
- Android CI generates the native plugin after Capacitor sync and must compile the generated Android project.
- Windows build, backend type-check, source ZIP, handover ZIP and release package must all pass in the latest workflow run.
- Use only artifacts produced by the latest successful run whose SHA matches the current PR head/merged application commit.
- Device acceptance required: new invoice, re-share, outstanding PDF, CRM reminder, CRM follow-up and payment confirmation from an Android device with WhatsApp Business signed in as +91 77779 70261.

## Previous live payroll changes retained
Effective 1 December 2026: Tushar INR 15,000 monthly; Lalo INR 15,000 monthly; Shiv INR 350 daily. Old base salary fields remain unchanged so November 2026 payroll continues using prior terms. Values were stored in the existing Owner snapshot and read-back verified.

## Do not reset existing data
Preserve the existing Supabase project and Owner workspace, customers, invoices, payments, vehicles, stock, expenses, staff, payroll settlements, attendance, advances, bookings, reviews, notification records and user roles. Do not use data reset or new-workspace creation to troubleshoot the WhatsApp issue.

## Security and future updates
CI APK is debug-signed unless the project owner securely configures the original production signing credentials. Do not invent, expose, commit, or embed production signing keys. Do not include Owner passwords, Supabase service-role keys, GitHub tokens, Firebase/Meta credentials, OAuth secrets or private keys in the handover. SHA-256 is a file integrity fingerprint, not a signing key.