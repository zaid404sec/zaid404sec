# WashDesk 2.20.11 release status

**Status:** corrective candidate; CI and physical OPPO acceptance required.

## Source findings
- The outstanding PDF save path had no timeouts around PDF generation, base64 conversion or native save.
- Browser fallback reported success after a synthetic anchor click and the shared Blob URL was revoked after 1.5 seconds, too soon for some Android WebView download flows.
- The native save result was not checked for a successful save completion result.
- Generated PDF signature was not checked at the final action boundary.
- The generic Android file-share plugin resolves when the share chooser opens; that does not prove WhatsApp accepted the PDF/caption or that a message was sent.
- Invoice caption showed paid/balance values but did not explicitly say “Payment received” and “Thank you for your payment.”

## 2.20.11 changes
- Add 30-second timeouts to PDF generation, DataURL conversion, Downloads save and share handoff.
- Validate non-empty PDF Blob and %PDF- signature before save/share.
- Require a native save completion result before claiming Android Downloads success.
- Extend browser Blob URL lifetime to 60 seconds; distinguish “download started” from “saved”.
- Add duplicate-action locks released in finally.
- Explicit success/failure messages for outstanding download/share.
- Keep outstanding download independent from WhatsApp share.
- Keep outstanding PDF + bill-wise caption in Android chooser. Owner manually selects WhatsApp Business and the intended customer, then verifies before Send.
- Invoice caption now explicitly includes payment received, thank-you, remaining balance or full-payment status.
- Invoice local save failure does not block its WhatsApp handoff.

## Version
- App 2.20.11.
- Android package com.washdesk.carwash.v50, side-by-side.
- PWA cache v52.
- Keep v48/v47/v46/v45 installed until existing cloud data and fresh backup are verified.

## Acceptance
See car-wash-erp/docs/Prime-Auto-Care-2.20.11-SETUP-AND-STATUS.txt. Test download, outstanding share and invoice paid-caption on the actual OPPO phone. CI does not prove WhatsApp Business runtime behaviour. Never send a statement without checking the recipient, PDF and caption. The app cannot confirm final send/delivery; the Owner presses Send manually.

## Safety
v50 uses a separate local storage sandbox and CI APK is debug-signed. No destructive migration, Supabase reset, credential reset or records rewrite.

## CRM / campaign / booking changes
- Added derived customer segmentation: Private-only, Taxi-only, mixed Private + Taxi, and other/unclassified. Customers and CRM show segment counts. Records are not rewritten or automatically merged.
- Added a Taxi price-change workspace in English, Hindi and Gujarati. It uses configured server-side AI where available and fact-bounded offline templates otherwise. The owner supplies and verifies previous/new amounts and effective date.
- Campaign list filters to existing WhatsApp offer consent and valid mobile numbers. It opens one customer chat at a time and requires manual recipient verification and Send. No automatic bulk sending is claimed.
- Booking confirmation reveal shortened to 650ms. Campaign form controls are responsive with larger touch targets.
- Existing five invoice PDF colour themes and A4 outstanding statement layout are retained.
- Device acceptance remains required on the actual OPPO handset. CI cannot prove WhatsApp sending or delivery.
