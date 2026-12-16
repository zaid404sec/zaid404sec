# PRIME AUTO CARE 2.22.1 — OWNER ACCEPTANCE CHECKLIST

## Before installing
- [ ] Download APK and EXE from the same successful workflow run.
- [ ] Verify SHA-256 checksums.
- [ ] Confirm Android signing fingerprint before considering an update.
- [ ] Keep the currently installed app until the new app's Owner login, cloud records and backup are verified.
- [ ] Do not reset Owner credentials or create a replacement workspace.

## Android
- [ ] Install the v53 candidate side-by-side only; do not overwrite an older package with an unverified signing key.
- [ ] Sign in with the existing Owner account.
- [ ] Confirm customers, vehicles, invoices, payments, bookings, staff, stock, expenses and reports.
- [ ] Test every existing module, navigation, refresh, app resume and offline/online recovery.
- [ ] Test invoice PDF creation, pagination, save/download and repeat share.
- [ ] Test outstanding statement PDF and WhatsApp Business attachment/caption/recipient.
- [ ] Test India (+91), UAE (+971) and other international phone formats.
- [ ] Test vehicle OCR suggestions; staff must confirm before saving.

## Windows
- [ ] Install and launch the EXE on the business laptop.
- [ ] Sign in with the existing Owner account.
- [ ] Confirm existing Electron userData is preserved.
- [ ] Verify Dashboard, Billing, CRM/CRN, Bookings, Customers/Vehicles, Inventory, Staff/Payroll, Payments, Expenses, Reports, Business Management and Settings.
- [ ] Verify invoice and outstanding PDFs and WhatsApp handoff behavior.

## Public website
- [ ] Open the exact current preview on desktop and phone.
- [ ] Rotate the real GLB vehicle by mouse/touch.
- [ ] Scroll through dirty, foam, rinse and polished stages.
- [ ] Test reduced-motion, data saver, WebGL-disabled and model/CDN failure fallbacks.
- [ ] Verify contact details, opening hours and canonical business address.
- [ ] Confirm service cards show the approved catalogue only.
- [ ] Confirm Engine Cleaning, Interior Cleaning and Cutter Polish are enquiry/quote-only.

## Booking website
- [ ] Confirm available slots come from the existing booking API.
- [ ] Verify operating hours 08:30–19:30 Asia/Kolkata.
- [ ] Verify private car and SUV prices against the approved guide.
- [ ] Taxi/commercial shows Regular Wash ₹250 only.
- [ ] Submit a test request and confirm it remains Pending until staff confirms.
- [ ] Ensure the 3D canvas never blocks the booking form.
- [ ] Confirm quote-only services cannot be submitted as standard priced wash appointments.

## Loyalty and financial safety
- [ ] Four fully paid eligible washes for the same customer and normalized vehicle registration.
- [ ] Confirm one reward is earned only after the fourth eligible paid wash.
- [ ] Different customers or different vehicle registrations must not share progress.
- [ ] Taxi/commercial/fleet/transport and non-wash invoices must not earn progress.
- [ ] Partial, cancelled, refunded and complimentary invoices must not earn progress.
- [ ] Do not perform concurrent multi-device redemptions until an atomic server-side ledger is implemented and verified.

## Known open items
- Atomic loyalty ledger and concurrent redemption safety.
- Matching Android release keystore/signature.
- Physical Android, Windows and multi-device acceptance.
- Invoice PDF page-two pagination and WhatsApp Business attachment/recipient behavior.
- Canonical business address confirmation.
- International phone/plate end-to-end validation.
- Verified current preview deployment.
- Official WhatsApp Cloud API credentials/webhooks for automated delivery; do not treat manual sharing as automation.