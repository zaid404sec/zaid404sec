# AI handover — start here

## Current corrective candidate: Prime Auto Care / WashDesk 2.20.12

Branch: fix/2.20.12-pdf-save-share-completion

- App version: 2.20.12.
- Android application ID: com.washdesk.carwash.v51 (debug-signed side-by-side candidate).
- Browser PWA cache: v53.
- Base: merged 2.20.9 main commit 8b72c9b7c606dd6393b260b287da23ab0494e2f2.
- Outstanding PDF download now has 30-second generation/conversion/save timeouts, PDF signature validation, and requires a returned native saved-file URI before claiming Android save success.
- Browser fallback retains the Blob URL for 60 seconds and reports “download started”, not “saved”.
- Outstanding download and share are separate, duplicate actions are blocked while active, and locks clear in finally.
- Outstanding WhatsApp share sends the A4 bill-wise PDF and caption through Android's share sheet. Owner must select WhatsApp Business and the correct customer manually, then verify before pressing Send.
- Invoice WhatsApp caption explicitly states payment received, thanks the customer, and reports remaining balance or full-payment status.
- File share chooser opening is not proof that WhatsApp accepted the PDF or sent the message.
- CRM wash interval remains exactly seven days from the last recorded service invoice; overdue drafts suggest tomorrow.
- The compiled MainActivity plugin-registration correction from 2.20.7 remains in place.

### Required reading
1. `car-wash-erp/docs/Prime-Auto-Care-2.20.12-SETUP-AND-STATUS.txt`
2. `AI_HANDOVER/RELEASE_2.20.12_STATUS.md`
3. `AI_HANDOVER/QUICK_REFERENCE_2.20.12.txt`
4. `AI_HANDOVER/PROJECT_STATE.md`

### Safe installation and acceptance
- Keep v48/v47/v46/v45 installed; v51 uses a separate local storage sandbox.
- Sign in with the existing Owner account, verify cloud-synced customers/invoices/payments and make a fresh backup before retiring an older version.
- Run the actual Android checks in the 2.20.12 setup guide. CI is not a substitute for the Owner handset test.
- Direct WhatsApp JID routing is undocumented. The fallback share sheet requires manual customer selection; verify the recipient, PDF and caption before pressing Send.
- Browser PWA cannot automatically attach a local PDF to a wa.me chat; use the native Android APK for the integrated attachment flow.
- No Supabase reset, Owner credential reset, destructive migration or secrets are part of this patch.

Current candidate adds CRM vehicle-class counts, an opt-in filtered Taxi price-change campaign in English/Hindi/Gujarati, and faster booking confirmation. See RELEASE_2.20.12_STATUS.md and QUICK_REFERENCE_2.20.12.txt.

2.20.12 adds optional payment reference / UTR recording and shows saved references on customer outstanding statements. The timeout message identifies the actual stage and does not blame Downloads permission for generation failures.
