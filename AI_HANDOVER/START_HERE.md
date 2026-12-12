# AI handover — start here

## Current merged release: Prime Auto Care / WashDesk 2.20.13

- Main branch commit: 83e1420cb0c74f31b96469953d827704a2e54f60
- Android app: 2.20.13; package com.washdesk.carwash.v52; PWA cache v54.
- PR #118 merged. CI run #698 passed Android, Windows, backend type-check and release packaging.
- Supabase communication-api version 2 is ACTIVE; Owner-only campaign recipient history is deployed.
- Android invoice/outstanding PDF uses native PdfDocument, bypassing the WebView PDFMake getBlob timeout from v51.
- Outstanding Download uses MediaStore Downloads and confirms the returned saved URI.
- Outstanding Share and Create Bill share the generated native PDF through the WhatsApp Business native bridge and provide a chooser fallback if direct customer routing fails.
- CRM vehicle segment cards filter the customer/lead list; service overdue uses the latest non-cancelled invoice and 7-day interval.
- Offers includes a customer campaign recipient picker with channel consent, vehicle segment filtering and a separate Taxi rate update workspace.
- Manual verification and Send remain required in WhatsApp. Queue status is not delivery proof.

## Required reading
1. car-wash-erp/docs/Prime-Auto-Care-2.20.13-SETUP-AND-STATUS.txt
2. AI_HANDOVER/RELEASE_2.20.13_STATUS.md
3. AI_HANDOVER/QUICK_REFERENCE_2.20.13.txt
4. AI_HANDOVER/PROJECT_STATE.md

## Device data safety
- Keep v51 and older apps installed while testing v52; package v52 has a separate local sandbox.
- Sign in to the existing Owner cloud workspace, verify customers/invoices/payments and create a fresh backup. Do not create a new workspace, reset Supabase or reset Owner credentials.
- CI APK is debug-signed. Original production signing keystore was not supplied; do not assume signature-compatible in-place upgrade.
- Actual Infinix NOTE 60 Pro runtime acceptance is still required. Verify PDF file, customer, WhatsApp attachment and caption before manually pressing Send.
- Background/closed-app Firebase push and unattended WhatsApp booking notifications are not active until the relevant Firebase/Meta/provider/worker credentials and templates are configured.

