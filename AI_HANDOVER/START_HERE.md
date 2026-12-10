# AI handover — start here

## Current release candidate: Prime Auto Care / WashDesk 2.20.7

Branch: fix/2.20.7-compiled-whatsapp-plugin-and-outstanding-pdf

- App version: 2.20.7.
- Android application ID: com.washdesk.carwash.v46 (debug-signed side-by-side candidate).
- Main scope: fix WhatsAppBusiness native plugin registration in generated Android MainActivity; inspect compiled APK DEX to verify registration; separate outstanding PDF save/download from WhatsApp handoff; fix CRM wash interval to exactly seven days from the last service invoice date.
- The 2.20.6 APK was inspected directly: the WhatsAppBusinessPlugin Java class was present but compiled MainActivity contained no onCreate() registration call. This caused the user-reported "WhatsAppBusiness plugin is not implemented on android" runtime error.
- 2.20.7 configures an exact package-path MainActivity.java with registerPlugin(WhatsAppBusinessPlugin.class) before super.onCreate(savedInstanceState).
- The Android job checks the generated APK's application ID and version, and decompiles MainActivity.onCreate from DEX. The build must fail unless the compiled method references both registerPlugin and WhatsAppBusinessPlugin.
- Customer profile exposes independent Download outstanding PDF and Share outstanding PDF on WhatsApp actions. PDF generation, file saving and WhatsApp handoff have separate error handling.
- Outstanding A4 PDF contains customer/mobile, vehicle account, invoice/date/vehicle, bill amount, paid amount, due amount, total due and payment instructions. WhatsApp caption contains bill-wise due summary and personalised payment follow-up.
- CRM UI is read-only at 7 days; persistence forces 7. Reminder due date = most recent non-cancelled service invoice date + 7 days. If overdue, draft proposes tomorrow based on the local current date.
- Existing customer WhatsApp consent gate remains.
- WhatsApp JID routing is undocumented. Successful Android intent launch does not guarantee WhatsApp Business honours a recipient hint. Owner handset acceptance is required; no silent sending.
- v46 is debug-signed and uses a separate local app sandbox. Keep v45 and older installed; verify same cloud workspace and fresh backup before retiring old versions. The production signing keystore was not supplied.

## Read first

1. car-wash-erp/docs/Prime-Auto-Care-2.20.7-SETUP-AND-STATUS.txt
2. AI_HANDOVER/RELEASE_2.20.7_STATUS.md
3. AI_HANDOVER/QUICK_REFERENCE_2.20.7.txt
4. AI_HANDOVER/SAFE_CHANGE_RULES.md
5. AI_HANDOVER/PROJECT_INDEX.md

No Supabase reset, Owner identity/role change, destructive data migration or Vercel deployment is included.
