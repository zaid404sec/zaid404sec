# WashDesk 2.20.10 release status

**Status:** corrective release candidate; awaiting CI on this branch and physical Owner handset acceptance.

## Confirmed causes found in 2.20.9
- `makePdfBlob()` awaited two optional `Image` loads (logo and car photo) without a timeout. If the WebView did not fire either `onload` or `onerror`, invoice PDF creation remained pending forever.
- PDFMake `getBlob(callback)` promises had no timeout. If PDFMake never returned its callback, the outstanding or invoice action remained stuck at Preparing.
- `blobAsDataUrl()` FileReader had no timeout.
- Native `FileSharer.save()` and `FileSharer.share()` calls had no deadlines. A pending plugin call could leave the action in Preparing.
- The toast hid itself after 5.2 seconds, often before a longer PDF/save/share action completed.
- Invoice `shareInvoice()` awaited Downloads saving before calling the WhatsApp PDF share bridge. A stalled save could prevent the WhatsApp share altogether.
- The invoice PDF status showed received totals, but the payment text and share caption did not clearly say "payment received" in full/partial terms.

## 2.20.10 corrections
1. **Bound every slow PDF step**
   - Optional logo and car photo: 5-second deadline, then built-in vector/text fallback.
   - PDFMake blob generation: 30-second deadline with explicit error.
   - FileReader base64 conversion: 25-second deadline with explicit error.
   - Native Android Downloads save: 18-second deadline.
   - Android native share sheet: 20-second deadline.
   - Browser/PWA file save: 20-second deadline.
2. **Clear progress and completion messages**
   - Toast accepts a duration so PDF actions show progress long enough for their bounded operation.
   - User sees separate stages: PDF preparation, file conversion/save or share menu opening, then explicit started/saved/opened/failed status.
   - Failure messages state that no file/share was confirmed; no false "sent" success is shown.
   - Duplicate clicks for the same invoice/customer action are blocked while the first operation runs.
3. **One documented PDF share path**
   - All invoice and outstanding PDF shares use `@capgo/capacitor-file-sharer` `share()`.
   - Supplies `filename`, `contentType`, base64 PDF, title, subject and `text: message`; Android implementation passes text as EXTRA_TEXT and opens the native chooser.
   - If native share-sheet opening fails, attempt `save()` to Downloads and open the saved customer's WhatsApp chat with the message; owner attaches the saved file.
   - Normal direct chat opening still uses the native WhatsApp bridge.
4. **Payment receipt message**
   - Invoice PDF includes a dynamic acknowledgement for fully paid, partially paid, complimentary, and unpaid bills.
   - Invoice WhatsApp caption explicitly confirms payment received (full/partial), any remaining balance, and thank-you.
   - Outstanding PDF and caption still include bill-wise due rows and thank-you.
5. **No accounting changes**
   - No customer, invoice, paid amount, payment, payroll, inventory or business records are modified by PDF generation/sharing.
   - Customer outstanding math remains based on each non-cancelled, non-complimentary invoice's remaining due balance.

## Acceptance on the Owner's Android phone
1. Keep v48/v47/v46/v45 installed. Install v49 alongside them.
2. Sign in with the existing Owner account; verify customers, vehicles, invoice list, payment history, balances and current total outstanding. Create/confirm a fresh backup.
3. Choose a test customer with at least one unpaid invoice and use **Download outstanding PDF**. Wait for the explicit final status; verify a non-empty PDF in Downloads / Prime Auto Care / Customer Statements.
4. Use **Share outstanding PDF**. The native Android chooser should open with both PDF and caption text. Select WhatsApp Business, search for and select the correct customer, and check bill-by-bill amounts, total and thank-you. Press Send only after review.
5. Create a test bill with payment recorded. Use **Share PDF**. Verify the PDF payment acknowledgement and WhatsApp caption say payment received in full or partial and show the remaining balance where applicable.
6. Test an unpaid bill and a complimentary bill; verify their own status wording.
7. Test the payment confirmation button after recording a payment; verify the pre-filled chat text, then press Send manually.
8. On a test environment only, simulate a stalled save/share call if possible; verify the timeout triggers a fallback or a visible error rather than leaving Preparing indefinitely.
9. Confirm CRM 7-day interval and overdue-tomorrow suggestion remain unchanged.
10. Confirm all data remains synced. Do not uninstall older apps until cloud continuity and backup are verified.

## Limits / honest status
- CI can verify validator logic, Android compilation, compiled plugin registration, Windows installer, backend typecheck and release package.
- CI cannot run WhatsApp Business on the Owner's OPPO or confirm it renders the caption identically. A chooser opening is not the same as a message being sent.
- Android `FileSharer.share()` sends the accompanying text using the platform's EXTRA_TEXT. Whether WhatsApp Business displays that text as expected must be checked on the actual phone.
- Owner must select WhatsApp Business, select/verify the customer, verify PDF + caption and manually press Send. No silent delivery or debt-collection automation is added.
- Browser PWA downloads the PDF and opens the text-prefilled chat; it cannot attach the local PDF automatically.

## Data / signing / push safety
- v49 has a new application ID and separate local Android data sandbox. Do not uninstall v48/v47/v46/v45 until the existing cloud workspace is checked and backed up.
- CI APK is debug-signed. Original production keystore was not provided; in-place signature-compatible update is not guaranteed.
- Existing Firebase JSON may target a previous package; for v49, native FCM stays disabled unless package ID matches. Local reminders remain.
- No Supabase reset, Owner password reset, destructive migration or secret rotation is part of this patch.
