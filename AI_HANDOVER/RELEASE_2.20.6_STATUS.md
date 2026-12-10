# Prime Auto Care / WashDesk 2.20.6 — Customer WhatsApp and OCR follow-up

**Status:** Candidate — PR #109; CI and physical Android acceptance pending  
**App version:** 2.20.6  
**Android package:** com.washdesk.carwash.v45 (debug-signed side-by-side)  
**Branch:** fix/customer-whatsapp-ocr-2-20-6

## Requested fixes
- Invoice and customer outstanding PDF share no longer falls back to a generic Android share chooser. That chooser loses the selected recipient and forces staff to search manually.
- Native PDF sharing uses the saved customer phone and the WhatsApp Business JID hint with the PDF content URI and caption. The user must verify and press Send; no auto-send is performed.
- The WhatsApp JID parameter is undocumented and can be ignored by WhatsApp on some versions or first-time chats. A successful intent launch is not proof of recipient selection; handset testing is required.
- Outstanding statement uses a professional A4 bill-wise PDF with invoice number, date, vehicle, bill total, paid and due columns, plus total outstanding. WhatsApp caption now lists bill-wise due amounts and total due with a personalised thank-you/payment follow-up.
- Customer profile has Edit customer details / mobile. New number validation prevents duplicate 10-digit Indian mobile numbers. Customer ID and existing invoice/payment relations remain unchanged.
- OCR combines adjacent OCR lines and handles hyphenated registration text plus common O/Q/D, I/L, S, Z and B confusions in numeric positions. Regression inputs include GJ 05 + AV-8-6-6-0 and Bharat-series format.
- Browser cache advances to v47.

## Files changed
- car-wash-erp/src/vehicle-scanner.js
- car-wash-erp/src/native-links.js
- car-wash-erp/android-native/WhatsAppBusinessPlugin.java
- car-wash-erp/index.html
- car-wash-erp/scripts/validate-app.mjs
- car-wash-erp/package.json
- car-wash-erp/capacitor.config.json
- car-wash-erp/sw.js
- .github/workflows/build-installers.yml

## Data safety
No Supabase schema migration, reset, destructive SQL, account/role change, customer-ID rewrite, invoice rewrite or payment rewrite is included.

## Release acceptance
1. CI: app validator, Android APK, Windows EXE, backend checks and complete source/handover package must pass.
2. Android handset: test WhatsApp Business with a known customer contact and confirm the exact customer chat opens with PDF and caption attached; confirm the user still controls Send.
3. Test invoice share, repeat invoice share, customer outstanding statement, edited customer mobile destination, split-line plate OCR and Bharat-series OCR.
4. Confirm existing cloud workspace records and create a fresh backup before retiring v44 or older installations.

CI success does not prove WhatsApp's undocumented JID routing or camera OCR on the owner's phone.
