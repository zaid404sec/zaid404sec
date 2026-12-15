# PRIME AUTO CARE 2.22.0 - OWNER ACCEPTANCE CHECKLIST

## Before installing
- [ ] Download builds from the same successful 2.22.0 GitHub Actions run.
- [ ] Check SHA256 checksums.
- [ ] Confirm Android APK signing fingerprint matches the currently installed app.
- [ ] Keep the existing app installed until new app login and cloud data are verified.
- [ ] Never reset Owner credentials or create a replacement workspace.

## Android
- [ ] Install only if package ID and signing certificate match.
- [ ] Sign in with the existing Owner account.
- [ ] Confirm customers, vehicles, invoices, payments, bookings, staff, stock and expenses.
- [ ] Confirm dark/light appearance setting and 3D dashboard treatment.
- [ ] Test one invoice PDF download and WhatsApp Business file-sharing flow.
- [ ] Test India and international phone numbers, including +91 and +971.
- [ ] Test vehicle registration manual entry and scanner suggestions without allowing uncertain OCR to overwrite a confirmed plate.

## Windows
- [ ] Install and launch the EXE on the business laptop.
- [ ] Sign in with the existing Owner credentials.
- [ ] Confirm the existing WashDesk user data is present.
- [ ] Verify dashboard, billing, CRM, bookings, inventory, staff/payroll, expenses and reports.
- [ ] Verify invoice and outstanding PDFs.

## Public website
- [ ] Open the exact preview URL on desktop and phone.
- [ ] Scroll through the dirty -> foam -> clean 3D transformation.
- [ ] Confirm the scene falls back correctly with reduced-motion, data saver or WebGL disabled.
- [ ] Verify contact details and canonical address with the Owner's business profile.
- [ ] Confirm all non-priced services are quote-only and no unapproved price is displayed.

## Booking website
- [ ] Confirm live slots come from the existing booking API.
- [ ] Verify operating hours 08:30-19:30.
- [ ] Verify all private car and SUV rates against the approved guide.
- [ ] Taxi/commercial shows Regular Wash Rs 250 only.
- [ ] Submit a test request and confirm it remains Pending until staff confirms.
- [ ] Ensure the decorative 3D canvas never blocks the booking form.

## Loyalty
- [ ] Four fully paid eligible washes for same customer + same normalized registration.
- [ ] Confirm the next qualifying wash is free.
- [ ] Test a different customer on same registration; progress must not mix.
- [ ] Test same customer with a different registration; progress must not mix.
- [ ] Taxi/commercial/fleet/transport must not earn loyalty.
- [ ] Partial, cancelled, refunded and complimentary invoices must not earn progress.
- [ ] Do not perform concurrent multi-device redemptions until the atomic ledger is deployed and verified.

## Known open items
- Atomic loyalty ledger and concurrent redemption safety.
- Android release keystore and matching signature verification.
- Physical device acceptance.
- Invoice PDF page-two pagination issue.
- Canonical business address confirmation.
- International phone/plate end-to-end validation.
