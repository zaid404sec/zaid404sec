# AI handover — start here

## Current corrective candidate: Prime Auto Care / WashDesk 2.20.9

Branch: `fix/2.20.9-customer-outstanding-recovery`

- App version: 2.20.9.
- Android application ID: `com.washdesk.carwash.v48` (debug-signed side-by-side candidate).
- Browser PWA cache: v50.
- Base: verified 2.20.8 main commit `1c478ba94dd852f8fd361c44cf9158096d08ba62`.

### Customer outstanding corrections
- Customer profile has separate Download outstanding PDF and Share outstanding PDF on WhatsApp actions.
- Both actions use a common statement builder and the same bill-wise A4 document, including bill date/number, vehicle, total, paid, due, total outstanding and a thank-you/payment note.
- Download is phone-independent; no phone number is required to save a statement.
- Android Downloads save failures now open a native file-share recovery path.
- If direct WhatsApp Business JID routing fails, the app opens Android's native file-share sheet with the PDF and caption. The user may need to choose WhatsApp Business and select the customer manually.
- The PDF save path and WhatsApp path have independent error reporting. A WhatsApp problem cannot block statement generation.
- The app does not silently send messages; verify the customer, attachment and caption before pressing Send.

### Other preserved fixes
- Android WhatsAppBusiness plugin registration and compiled APK DEX verification from 2.20.7.
- Invoice PDF save fallback and separate invoice WhatsApp hand-off from 2.20.8.
- CRM wash interval fixed at exactly seven days; overdue drafts offer tomorrow.
- No Supabase reset or business-record migration is included.

### Required reading
1. `car-wash-erp/docs/Prime-Auto-Care-2.20.9-OUTSTANDING-RECOVERY.txt`
2. `AI_HANDOVER/RELEASE_2.20.9_STATUS.md`
3. `AI_HANDOVER/QUICK_REFERENCE_2.20.9.txt`
4. `AI_HANDOVER/PROJECT_STATE.md`

### Safe installation and acceptance
- Keep v47 and older installed; v48 has a separate local storage sandbox.
- Sign in with the existing Owner account, verify the same cloud customers/invoices/payments and make a fresh backup.
- Test one customer's Download outstanding PDF, then Share outstanding PDF on WhatsApp; also test a customer with no mobile number for the download-only path.
- CI does not replace a physical Android test. WhatsApp's JID routing hint is undocumented; verify the actual chat and PDF before pressing Send.
