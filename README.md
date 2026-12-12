# Prime Auto Care / WashDesk 2.20.13 — merged v52 release

- Release commit: 83e1420cb0c74f31b96469953d827704a2e54f60 (PR #118 merged).
- Android package: com.washdesk.carwash.v52; app version 2.20.13; PWA cache v54.
- CI run #698 passed Android APK, Windows EXE, backend type-check and full release packaging.
- Android invoice/outstanding PDFs use native PdfDocument; Outstanding Download saves through MediaStore and confirms the URI; WhatsApp handoff shares the PDF via FileProvider.
- Customers/CRM have clickable Private/Taxi/Both/Other filters, mobile customer cards, 7-day service-overdue names, and Owner-only campaign recipient history.
- Offers has a separate consent-filtered customer campaign picker and Taxi rate-update drafts in English/Hindi/Gujarati.
- Supabase communication-api is deployed as version 2 (ACTIVE) with Owner-only recipient-level job history.
- Physical Infinix NOTE 60 Pro / WhatsApp Business acceptance is still required. CI does not prove recipient routing or delivery.
- Keep previous APK versions installed until v52 Owner cloud data is verified and backed up. CI APK is debug-signed; production keystore was not supplied.

Read `car-wash-erp/docs/Prime-Auto-Care-2.20.13-SETUP-AND-STATUS.txt` and `AI_HANDOVER/QUICK_REFERENCE_2.20.13.txt` first.

---

Learning, building, and improving one project at a time.
