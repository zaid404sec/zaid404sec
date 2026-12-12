# WashDesk 2.20.13 — release status

## Build
- Version: 2.20.13
- Android ID: com.washdesk.carwash.v52
- PWA cache: v54
- Source PR #118 merged.
- Main merge commit: 83e1420cb0c74f31b96469953d827704a2e54f60
- CI run #698 passed all four jobs: Android APK, Windows EXE, backend type-check and full release packaging.
- CI validated Android manifest v52 and DEX registration of WhatsAppBusinessPlugin.
- Release-package SHA256SUMS.txt verified all eight packaged files.

## What changed
- Android invoice and outstanding PDFs now use native PdfDocument instead of the WebView PDFMake getBlob callback that timed out in v51.
- Outstanding Download writes to public Downloads using MediaStore and returns a saved URI; success is only shown after that confirmation.
- Outstanding Share uses the same bill-wise native PDF and FileProvider URI; it attempts WhatsApp Business direct customer routing and falls back to Android chooser.
- Create Bill generates a native invoice PDF and opens WhatsApp Business with the thank-you / payment status caption. An optional local save failure does not stop the WhatsApp attachment handoff.
- Added optional payment reference / UTR in bill initial payment, Add Payment and Edit Payment; displayed in payment history and outstanding statement.
- Customer/CRM vehicle segment cards are interactive filters.
- Mobile Customers uses cards; desktop keeps its table.
- CRM shows latest-service >7-day overdue customers by name/date/vehicle and separate manual overdue tasks.
- Offers contains a targeted customer campaign picker filtered by channel consent, vehicle segment and phone. Existing group-post workflow remains separate.
- Taxi rate-update drafts in English/Hindi/Gujarati with owner-confirmed prices/effective date and manual one-by-one recipient review.
- CRM recipient history reads actual campaign queue records; Edge Function v2 now returns campaign/customer IDs, recipient, provider state and timestamps, gated to Owner role.
- Booking confirmation display is quicker.

## Production/backend
- Existing Supabase project jkjudmkqaebrgllemris remains ACTIVE_HEALTHY.
- communication-api Edge Function deployed as version 2, status ACTIVE, verify_jwt=false; manual JWT/workspace role verification remains inside the function.
- No database migration was needed. No SQL schema, customer, invoice, payment, payroll or inventory data was reset or rewritten.
- Recipient-level campaign history is Owner-only.
- Automated provider campaign sends depend on Meta/Exotel secrets, approved templates and PAC_WORKER_SECRET/scheduler setup. Missing readiness is reported; no automated sending is claimed.
- Background push is not enabled in the v52 APK without matching Firebase config and service-account setup. Local/foreground alerts remain.

## Physical release gate
- CI success is not device acceptance. The actual Infinix NOTE 60 Pro / XOS 16.3 test must confirm:
  1. Outstanding statement generation and Downloads URI/file.
  2. Outstanding WhatsApp attachment + correct customer + caption.
  3. Create Bill invoice PDF + correct customer + payment thank-you caption.
  4. CRM segment filters, 7-day overdue list, campaign audience names/statuses and Taxi rate workspace.
- WhatsApp may ignore the undocumented JID extra. When it does, share-sheet fallback requires manual customer selection. The user must verify recipient, PDF and caption and press Send.
- APK is debug-signed; production keystore not supplied. Install v52 side-by-side; keep older apps and verify cloud sync/backups before retiring anything.
