# Prime Auto Care / WashDesk 2.20.6 — Release status

**Status:** Merged to main; GitHub Actions main run #621 passed. Physical Android/WhatsApp/OCR acceptance remains pending.  
**App version:** 2.20.6  
**Android package:** com.washdesk.carwash.v45 (debug-signed side-by-side)  
**Main commit:** 370cc65ccefb57fb48892510568028dd583ac9f6  
**Main build:** https://github.com/zaid404sec/zaid404sec/actions/runs/48485546547

## Implemented
- Invoice and customer outstanding PDF actions attempt WhatsApp Business using the saved customer's JID hint, PDF content URI and personalised caption. The generic Android chooser fallback was removed because it loses the selected recipient.
- Outstanding statement retains the professional A4 bill-wise template: invoice number, date, vehicle, bill total, paid amount, due amount and total outstanding. The WhatsApp caption includes bill-wise due details and a personalised thank-you/payment follow-up.
- Customer profile supports Edit customer details / mobile. Invalid and duplicate Indian mobile numbers are rejected; customer ID and invoice/payment relationships are preserved.
- OCR joins adjacent text lines and normalizes common O/Q/D, I/L, S, Z and B confusions in numeric positions. Regression tests cover GJ 05 + AV-8-6-6-0 and Bharat-series formats.
- Browser PWA cache is v47.
- No Supabase reset/schema migration, destructive SQL, account/role change, customer-ID rewrite, invoice rewrite or payment rewrite.

## WhatsApp limitation — do not overstate
WhatsApp's JID routing parameter is undocumented and may be ignored, especially for first-time chats. The native Android intent returning successfully proves only that the intent launched; it does not prove WhatsApp selected the requested customer or attached the PDF. The owner must verify the destination and press Send. The app does not auto-send. Real-device acceptance remains mandatory.

## Release files and build
Main-branch GitHub Actions run #621 passed:
- Android APK
- Windows x64 EXE installer
- Backend type check
- App/source validation
- Project source archive
- Complete AI handover archive
- Full release package

## Data safety and installation
The CI APK is debug-signed and uses package ID com.washdesk.carwash.v45, so it installs side-by-side. Keep v44 and older installed. Sign in to the existing Owner workspace, verify cloud-synced business data, and create a fresh backup before retiring older packages. Unsynced offline-only data may not migrate between package IDs. The original production signing keystore was not supplied.

## Physical acceptance checklist
1. Invoice PDF to a known WhatsApp Business customer.
2. Repeat invoice PDF share.
3. Customer outstanding PDF with bill-wise due rows.
4. Edit customer mobile and verify next destination.
5. OCR a two-line GJ registration such as GJ 05 / AV-8-6-6-0.
6. Test Bharat-series OCR and manually verify digits.
7. Windows EXE startup and existing business modules.

CI success is not proof of WhatsApp JID routing or camera OCR on the owner's handset.