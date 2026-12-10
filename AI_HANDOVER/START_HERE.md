# AI handover — start here

## Current corrective candidate: Prime Auto Care / WashDesk 2.20.8

Branch: `fix/2.20.8-independent-pdf-and-share-recovery`

- App version: 2.20.8.
- Android application ID: `com.washdesk.carwash.v47` (debug-signed side-by-side candidate).
- Browser PWA cache: v49.
- Base: verified 2.20.7 main commit `645408b005ebfe072a12d15ca906a1d651f363aa`.
- Invoice local PDF saving now has an independent browser Blob download fallback if native Downloads save fails.
- Invoice PDF + WhatsApp is now sequenced so a local save error does not abort the WhatsApp PDF/caption hand-off.
- Customer > Download outstanding PDF no longer requires the customer to have a mobile number; customer WhatsApp share still requires a valid number.
- The outstanding PDF template remains a bill-wise A4 statement.
- CRM wash interval is fixed at exactly seven days from the last recorded service invoice; overdue draft messages suggest tomorrow.
- The 2.20.7 Android registration correction remains in this branch: MainActivity explicitly registers WhatsAppBusinessPlugin and CI inspects compiled APK DEX.

### Required reading
1. `car-wash-erp/docs/Prime-Auto-Care-2.20.8-SETUP-AND-STATUS.txt`
2. `AI_HANDOVER/RELEASE_2.20.8_STATUS.md`
3. `AI_HANDOVER/QUICK_REFERENCE_2.20.8.txt`
4. `AI_HANDOVER/PROJECT_STATE.md`

### Safe installation and acceptance
- Keep v46/v45 installed; v47 uses a separate local storage sandbox.
- Sign in with the existing Owner account, verify cloud-synced customers/invoices/payments and make a fresh backup.
- Run the actual Android tests in the 2.20.8 setup guide. CI is not a substitute for the Owner handset test.
- WhatsApp's JID routing hint is undocumented. Inspect the actual customer chat, attachment and caption; the owner must press Send.
- No Supabase reset, Owner password reset, destructive migration or secrets are part of this patch.
