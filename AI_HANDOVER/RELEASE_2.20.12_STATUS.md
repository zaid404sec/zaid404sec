# Prime Auto Care / WashDesk 2.20.12 — Release Candidate

- Branch: feat/2.20.12-payment-reference-pdf-diagnostics
- PR: https://github.com/zaid404sec/zaid404sec/pull/117
- App: 2.20.12
- Android package: com.washdesk.carwash.v51
- PWA cache: v53
- Base: 2.20.11 candidate / PR #116

## Functional additions
- Optional UPI / bank transaction reference / UTR added to initial bill payment, Record Payment and Edit Payment forms.
- Payment history and customer Outstanding PDF show saved payment references.
- Historical payment objects are not rewritten; missing references render as —.
- PDF timeout diagnostics identify the stage. A PDF generation failure no longer instructs the Owner to check Downloads permission.
- Carries forward customer segmentation, taxi-rate campaign drafts in English/Hindi/Gujarati, faster booking confirmation, and 2.20.11 PDF handoff changes.

## Release gates
- CI builds Android APK, Windows EXE, project source, complete handover and checksums.
- Device tests on Infinix NOTE 60 Pro / XOS 16.3 are still required for PDF generation speed, Downloads save, and WhatsApp Business attachment/caption behavior.
- Direct WhatsApp jid routing is not an official public API. Community reports indicate the direct recipient route can require an existing chat history; if WhatsApp ignores the JID it may show a contact picker. Android ACTION_SEND does not define a recipient. User must verify customer, PDF and caption before pressing Send.
- No Supabase reset, destructive data migration, automatic tariff update, or unattended customer messaging is included.

## Safety
- Install v51 side-by-side. Keep v50/v49 and older installations until existing cloud data is verified and backed up.
- CI APK is debug-signed. Do not assume it can replace a production-signed installation.
