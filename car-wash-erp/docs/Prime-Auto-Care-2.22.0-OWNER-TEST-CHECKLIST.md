# PRIME AUTO CARE 2.22.1 — OWNER ACCEPTANCE CHECKLIST

## Before installing
- [ ] Download APK and EXE from the same successful run 799.
- [ ] Verify SHA-256 against the included SHA256SUMS.txt.
- [ ] APK signing variant is DEBUG; install only side-by-side for testing. Do not replace the currently installed app.
- [ ] Keep the currently installed app until Owner login, cloud data and backup are verified.
- [ ] Do not reset Owner credentials or create a replacement workspace.

## Android
- [ ] Install v53 side-by-side only; confirm package com.washdesk.carwash.v53.
- [ ] Sign in with the existing Owner account.
- [ ] Confirm customers, vehicles, invoices, payments, bookings, staff, stock, expenses and reports.
- [ ] Test every existing module, navigation, refresh, app resume and offline/online recovery.
- [ ] Test Light and Dark modes after restart.
- [ ] Test invoice PDF creation, pagination, save/download and repeat share.
- [ ] Test outstanding statement PDF and WhatsApp Business attachment/caption/recipient.
- [ ] Test India (+91), UAE (+971) and other international phone formats.
- [ ] Test vehicle OCR suggestions; staff must confirm before saving.
- [ ] Verify local device backup and safe restore using a disposable test dataset; do not test restore against production records.

## Windows
- [ ] Install and launch the EXE on the business laptop without removing existing userData.
- [ ] Sign in with the existing Owner account.
- [ ] Confirm existing Electron userData is preserved.
- [ ] Verify Dashboard, Billing, CRM/CRN, Bookings, Customers/Vehicles, Inventory, Staff/Payroll, Payments, Expenses, Reports, Business Management and Settings.
- [ ] Verify Light and Dark modes persist after restart.
- [ ] Verify invoice and outstanding PDFs and WhatsApp handoff behavior.

## Public website and 3D
- [ ] Open https://prime-auto-care-8747bifwk-mz03200786-2785s-projects.vercel.app/ on desktop and phone.
- [ ] Rotate the real GLB vehicle by mouse and touch.
- [ ] Scroll through dirty, foam, rinse and polished stages.
- [ ] Test reduced-motion, data saver, WebGL-disabled and model/CDN failure fallbacks.
- [ ] Verify contact details, opening hours and canonical business address.
- [ ] Confirm service cards show the approved catalogue only.
- [ ] Confirm Engine Cleaning, Interior Cleaning and Cutter Polish are enquiry/quote-only.
- [ ] Confirm the booking/contact controls remain usable while the 3D scene loads and after a model failure.

## Booking website
- [ ] Open https://prime-auto-care-8747bifwk-mz03200786-2785s-projects.vercel.app/booking/ on desktop and phone.
- [ ] Confirm available slots come from the existing booking API.
- [ ] Verify operating hours 08:30–19:30 Asia/Kolkata.
- [ ] Verify private car and SUV prices against the approved guide.
- [ ] Taxi/commercial shows Regular Wash ₹250 only.
- [ ] Submit a controlled test request and confirm it remains Pending until staff confirms.
- [ ] Ensure the 3D canvas never blocks the booking form.
- [ ] Confirm quote-only services cannot be submitted as standard priced wash appointments.

## Backup and portability
- [ ] Treat the current in-app export as device backup only.
- [ ] Full cloud export/import into a different Supabase database is still an implementation gate, not an available feature.
- [ ] Before any future cloud restore, create a separate target project and a verified backup; never use production as a test target.
- [ ] Confirm the restore design excludes passwords, Auth refresh tokens, Vault secrets, API keys, device push tokens and access-code hashes.
- [ ] Require a dry-run report, destination workspace remapping and transactional rollback before any cloud restore is approved.

## Loyalty and financial safety
- [ ] Four fully paid eligible washes for the same customer and normalized vehicle registration.
- [ ] Confirm one reward is earned only after the fourth eligible paid wash.
- [ ] Different customers or different vehicle registrations must not share progress.
- [ ] Taxi/commercial/fleet/transport and non-wash invoices must not earn progress.
- [ ] Partial, cancelled, refunded and complimentary invoices must not earn progress.
- [ ] Do not perform concurrent multi-device redemptions until an atomic server-side ledger is implemented and verified.

## Remaining gates
- Full cloud workspace export/import and cross-database restore.
- Atomic loyalty ledger and concurrency safety.
- Matching Android release keystore/signature for any in-place update.
- Physical Android, Windows and multi-device acceptance.
- Invoice PDF pagination and WhatsApp Business attachment/recipient behavior.
- Gemini secret provisioning, live AI call and safe tool-using business agent.
- Firebase credentials for closed-app push.
- Official WhatsApp Cloud API credentials/webhooks for automated delivery; do not treat manual sharing as automation.

## Cloud owner identity confirmation — required before cloud restore
- [ ] Confirm which existing Owner login is the canonical business-data owner.
- [ ] Resolve the mismatch between the workspace owner reference, the role='owner' membership and the user IDs that own the shared sync payloads.
- [ ] Do not change membership roles, owner pointers, customer rows or user accounts until this mapping is confirmed.
- [ ] Create and verify a separate test Supabase project before attempting portable cloud import.
