# AI handover — start here

## Current corrective candidate: Prime Auto Care / WashDesk 2.20.10

Branch: `fix/2.20.10-pdf-timeouts-and-message-reliability`

- App version: 2.20.10.
- Android application ID: `com.washdesk.carwash.v49` (debug-signed side-by-side candidate).
- Browser PWA cache: v51.
- Base: main commit `8b72c9b7c606dd6393b260b287da23ab0494e2f2` (2.20.9).
- PDF generation no longer waits indefinitely for local logo/car-photo assets: optional artwork has a five-second load deadline and the existing vector/fallback rendering continues.
- Invoice/outstanding PDFMake callbacks have 30-second deadlines; DataURL conversion has a 25-second deadline; Android Downloads save and share-sheet calls have bounded waits.
- Long PDF actions now show stage-specific progress and explicit success/failure messages; duplicate taps for the same invoice/customer action are suppressed while the current operation runs.
- Invoice PDF sharing no longer waits for a local Downloads save first. Both invoice and outstanding PDF sharing use the documented native file share sheet with the accompanying caption text.
- Invoice caption/PDF now explicitly state payment received (in full or partial), remaining balance and thank-you. Outstanding captions retain bill-wise due amounts, total outstanding, payment verification and thank-you.
- If Android share-sheet opening fails, the app attempts to save the PDF and open the intended customer chat with the caption so the owner can attach the saved PDF manually.
- CRM wash interval remains exactly seven days from the last recorded service invoice; overdue drafts suggest tomorrow.
- The compiled MainActivity plugin-registration correction from 2.20.7 remains in place.

### Required reading
1. `car-wash-erp/docs/Prime-Auto-Care-2.20.10-SETUP-AND-STATUS.txt`
2. `AI_HANDOVER/RELEASE_2.20.10_STATUS.md`
3. `AI_HANDOVER/QUICK_REFERENCE_2.20.10.txt`
4. `AI_HANDOVER/PROJECT_STATE.md`

### Safe installation and acceptance
- Keep v48/v47/v46/v45 installed; v49 uses a separate local storage sandbox.
- Sign in with the existing Owner account, verify cloud-synced customers/invoices/payments, and create a fresh backup before retiring an older version.
- Run the actual Android checks in the 2.20.10 setup guide. CI is not a substitute for the Owner handset test.
- The Android share sheet confirms only that the chooser opened, not that WhatsApp sent the file. Select WhatsApp Business, verify the correct customer, PDF and caption, then press Send.
- Browser PWA downloads the PDF and opens the customer chat with caption text; the owner must attach the downloaded PDF manually.
- No Supabase reset, Owner credential reset, destructive migration or secrets are part of this patch.
