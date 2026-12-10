# WhatsApp Business PDF handoff — 2.20.3

## Incident evidence
Owner supplied a screenshot and a 35.9-second screen recording on 10 December 2026. The screenshot shows that an invoice PDF was generated and saved in Downloads, but the app reported: “WhatsApp Business could not open the PDF share”. The video shows the customer account with outstanding balance, then the Invoices list, then an invoice preview. The recording does not include Android Logcat, so it does not identify the exact Java exception or exact failing stage.

## What was wrong with the prior implementation
The previous native bridge had a single PDF launch attempt: ACTION_SEND with application/pdf, a package restriction to com.whatsapp.w4b, EXTRA_STREAM, EXTRA_TEXT, a FileProvider content URI and the undocumented jid hint. If Android/WhatsApp Business rejected that particular intent, the method stopped. The JS layer then showed a generic error, hiding the native stage and exception details.

The evidence proves the PDF generation/download path succeeded and the WhatsApp handoff failed. Without Logcat from the Owner's device, do not claim a specific exception such as a FileProvider authority mismatch or WhatsApp MIME handler defect.

## 2.20.3 changes
- First attempt: send application/pdf directly to com.whatsapp.w4b with the customer JID hint.
- Second attempt: retry the same package-restricted WhatsApp Business PDF share without the undocumented JID hint.
- Third attempt: if WhatsApp Business still rejects the package-restricted intent, open Android's system share chooser with the same PDF stream, caption, ClipData and URI read permission. The Owner must select WhatsApp Business in this fallback.
- Keep the dedicated FileProvider, private cache path and explicit temporary URI read grant.
- Return a strategy label on success and log the precise failed stage/exception on failure.
- Surface the Android diagnostic in the UI error instead of the old generic text.
- New release version 2.20.3 and Android package com.washdesk.carwash.v42. It installs alongside v41 and older versions.

## Shared entry points
The existing app flows continue to call the common shareWhatsAppFile bridge:
- Save/new invoice and repeat invoice share.
- Customer > Share outstanding bills.
- CRM reminders/follow-ups and payment confirmation use the text chat bridge; these do not need PDF attachment handling.

## Owner handset acceptance — mandatory
Automated CI only proves that the Java plugin compiles and the web/desktop code validates. It does not test the WhatsApp Business installation or account on the Owner's phone.

1. Keep v41/older app installed. Install v42 beside it; do not clear app data.
2. Sign in to the existing Owner workspace and confirm existing customers, vehicles, invoices and payments are still present.
3. Confirm WhatsApp Business package com.whatsapp.w4b is installed and signed in as +91 77779 70261.
4. Test a newly saved invoice to a consenting customer whose correct number is stored.
5. Test Share again on the same saved invoice.
6. Test Customer > Share outstanding bills.
7. If direct WhatsApp Business routing is rejected, verify Android chooser appears and select WhatsApp Business manually.
8. Confirm the customer chat, PDF attachment and caption before pressing Send. Never send to an unintended recipient.
9. Test CRM reminder, CRM follow-up and payment confirmation text separately.
10. If the app still reports an error, capture Android Logcat filtered by PACWhatsAppShare and share the exact error/stage. The updated message should now include this detail.

## Privacy and security
The phone/customer data shown in screenshots must not be copied into test fixtures or documentation. Do not place owner passwords, Supabase service-role keys, GitHub tokens, WhatsApp credentials, signing keystores or passwords in the source or handover ZIP. SHA-256 checksums are integrity fingerprints, not private signing keys.
