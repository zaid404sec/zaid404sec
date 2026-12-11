# AI handover — start here

## Current corrective candidate: Prime Auto Care / WashDesk 2.20.10

Branch: `fix/2.20.10-outstanding-pdf-download-share`

- App version: 2.20.10.
- Android application ID: `com.washdesk.carwash.v49` (debug-signed side-by-side candidate).
- Browser PWA cache: v51.
- Base: main commit `1c478ba94dd852f8fd361c44cf9158096d08ba62` (2.20.8).
- Customer > Download outstanding PDF and Customer > Share outstanding PDF now use separate handlers; downloading does not call WhatsApp, and WhatsApp sharing does not wait for Downloads saving.
- The bill-wise A4 PDF keeps invoice/date/vehicle/bill/paid/due details and total outstanding. The WhatsApp caption now includes bill-wise amounts, the total, a payment-verification request and a thank-you.
- Outstanding statements use Android's native share sheet first, carrying the PDF and thank-you caption. The Owner selects WhatsApp Business and the correct customer manually. This avoids relying on the undocumented WhatsApp recipient JID hint. Invoice PDF shares retain direct routing plus a share-sheet fallback.
- The invoice PDF path from 2.20.8 is preserved.
- CRM wash interval remains exactly seven days from the last recorded service invoice; overdue drafts suggest tomorrow.
- The compiled MainActivity plugin-registration correction from 2.20.7 remains in place.

### Required reading
1. `car-wash-erp/docs/Prime-Auto-Care-2.20.10-SETUP-AND-STATUS.txt`
2. `AI_HANDOVER/RELEASE_2.20.10_STATUS.md`
3. `AI_HANDOVER/QUICK_REFERENCE_2.20.10.txt`
4. `AI_HANDOVER/PROJECT_STATE.md`

### Safe installation and acceptance
- Keep v48/v47/v46/v45 installed; v49 uses a separate local storage sandbox.
- Sign in with the existing Owner account, verify cloud-synced customers/invoices/payments and make a fresh backup before retiring an older version.
- Run the actual Android checks in the 2.20.10 setup guide. CI is not a substitute for the Owner handset test.
- Direct WhatsApp JID routing is undocumented. The fallback share sheet requires manual customer selection; verify the recipient, PDF and caption before pressing Send.
- Browser PWA cannot automatically attach a local PDF to a wa.me chat; use the native Android APK for the integrated attachment flow.
- No Supabase reset, Owner credential reset, destructive migration or secrets are part of this patch.
