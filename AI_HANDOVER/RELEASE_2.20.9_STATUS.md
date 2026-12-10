# WashDesk 2.20.9 release status

**Status:** corrective release candidate; awaiting branch CI and physical Owner handset acceptance.

## Confirmed defect in the 2.20.8 code
- Customer profile's download and WhatsApp buttons both dispatched into one shared `shareCustomerOutstanding(cid, saveOnly)` routine.
- The routine generated the statement, converted it to a Data URL, then awaited the Downloads save before attempting WhatsApp. That unnecessarily coupled the two actions: a failed or stalled native save could block WhatsApp.
- The Android PDF bridge had only one direct WhatsApp Business intent. There was no secondary Android share-sheet route if WhatsApp rejected that intent.
- The app's tests had asserted the shared function existed and contained both paths, but did not enforce independent top-level action handlers.

## 2.20.9 changes
1. **Outstanding PDF download**
   - Dedicated `downloadCustomerOutstandingPdf(cid)` handler.
   - PDF generation is kept separate from WhatsApp.
   - Native Downloads saving is attempted first; if it throws, browser Blob download is attempted.
   - Download remains possible even if the customer has no mobile number.
2. **Outstanding PDF WhatsApp share**
   - Dedicated `shareCustomerOutstanding(cid)` handler.
   - Generates the same A4 bill-wise statement and immediately calls the native PDF share bridge; it does not call or wait for Downloads save.
   - Caption contains a bill-by-bill due summary, total outstanding, a request to share proof if already paid, and a thank-you.
   - The PDF itself also includes a thank-you footer.
3. **Native Android share recovery**
   - Outstanding statements use `@capgo/capacitor-file-sharer` Android share sheet as the first route with the same PDF and caption. This avoids relying on WhatsApp's undocumented `jid` hint for a debt statement. The Owner must manually select WhatsApp Business, open the correct customer chat, verify attachment/caption, and press Send.
   - Normal invoice PDF sharing keeps its direct WhatsApp Business route with share-sheet recovery if that route fails.
4. **Regression checks**
   - Validate separate click dispatch and independent handlers.
   - Validate Download includes native save plus Blob fallback.
   - Validate Share does not call Downloads saving and includes thank-you/bill summary.
   - Validate native direct route plus caption-preserving share-sheet recovery.
5. **Versioning**
   - App version 2.20.9.
   - Android app ID `com.washdesk.carwash.v48` (side-by-side).
   - PWA cache v50.
   - Workflow and native-push package gate updated for v48. If any existing Firebase JSON targets a prior package, FCM stays disabled rather than breaking the build; local reminders remain.

## Acceptance required on the Owner's Android phone
1. Keep all older Prime Auto Care apps installed. Install v48 alongside v47/v46/v45.
2. Sign in to the existing Owner account. Confirm the same cloud workspace, customer list, invoices, paid amounts and total outstanding. Create/confirm a fresh backup.
3. Choose a consenting test customer with at least one unpaid bill. Open that customer profile.
4. Tap **Download outstanding PDF**. Confirm a non-empty A4 bill-wise statement appears under Downloads / Prime Auto Care / Customer Statements (or the browser Downloads fallback).
5. Repeat the download after disabling/denying native file save only if a safe test environment is available; ensure Blob fallback is offered.
6. Tap **Share outstanding PDF on WhatsApp**. Confirm the PDF appears. Check bill-by-bill amounts, total, thank-you caption and intended recipient. If Android share sheet appears, select WhatsApp Business and the correct customer. Do not send until verified.
7. Verify the customer chat has the caption and attached PDF. The owner must press Send manually.
8. Separately test invoice Save PDF and invoice PDF WhatsApp, confirming the thank-you caption is present.
9. Confirm CRM's seven-day interval is unchanged and overdue draft still suggests tomorrow.
10. Confirm all records remain in sync; no customer/invoice/payment data is rewritten by this patch.

## Limits / honest status
- CI verifies the app's source validators, Android compile, manifest/DEX plugin registration, Windows installer, backend typecheck and release packaging.
- CI cannot exercise WhatsApp Business on the Owner's OPPO. Physical acceptance is pending until the actual device test above is completed.
- WhatsApp's `jid` extra is undocumented. Direct routing can fail or be ignored on some WhatsApp versions. The share-sheet fallback intentionally requires manual recipient selection. Always verify before Send.
- The browser PWA cannot auto-attach a local PDF to a wa.me chat. Use the Android APK for the integrated attachment workflow.
- There is no silent send or unattended debt-collection automation in this change.

## Data and signing safety
- v48 is a new Android package and uses a separate local data sandbox. Do not uninstall v47/v46/v45 until cloud data is confirmed and backed up.
- CI APK is debug-signed. Production signing keystore was not supplied; signature-compatible in-place update is not guaranteed.
- No Supabase reset, Owner password reset, destructive migration or secret rotation is part of this patch.
