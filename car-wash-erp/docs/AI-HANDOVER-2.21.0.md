# PRIME AUTO CARE / WASHDESK — AI HANDOVER 2.21.0

## Mission and working rule
Continue the existing repository at `zaid404sec/zaid404sec`; application root is `car-wash-erp/`. Update in place. Do not create a new app unless the current architecture truly cannot support the request. Preserve existing records, account access, workspace ownership and all modules. Never run a destructive migration, data reset or account reset.

Active implementation branch:
`update/prime-auto-care-premium-3d-release`

Version target:
`2.21.0`

Current Android application ID:
`com.washdesk.carwash.v52`

## Connected systems
- Vercel project: `prime-auto-care`; production domain `https://prime-auto-care-sigma.vercel.app`; project ID is in the Vercel project dashboard.
- Supabase project: `jkjudmkqaebrgllemris`.
- Existing public booking API is a Supabase Edge Function named `booking-api`.
- Public website source: `car-wash-erp/website/index.html`.
- Booking page source: `car-wash-erp/website/booking/index.html`.
- App source: `car-wash-erp/index.html`.
- Edge function source: `car-wash-erp/supabase/functions/booking-api/index.ts`.
- 3D scene source: `car-wash-erp/website/pac-3d-scene.js`.

Production is live data. The current public booking settings were read-only verified as Asia/Kolkata, 08:30–19:30, 30-minute slots, capacity two. This branch must not overwrite them.

## Brand and visual requirements
PRIME AUTO CARE premium black-and-gold, cinematic lighting and automotive presentation. Website inspiration came from user-provided video references: premium automotive hero presentation, immersive product showcase, cinematic cabin transitions. Do not copy third-party logos, vehicles, site copy or branding.

The current 3D car is a custom procedural Three.js mesh. It loads lazily from the browser CDN only when the canvas enters view. Reduced motion, data-saver and unavailable WebGL/CDN must fall back without blocking content or booking controls. The booking form remains a fast, simple workflow with live slots and pending-confirmation wording.

## Confirmed commercial rate card
Private 5-seater:
- Regular Wash ₹250
- Foam Wash ₹350
- Wax & Shine ₹450
- Outside Wash ₹150

Private 7-seater / SUV:
- Regular Wash ₹300
- Foam Wash ₹400
- Wax & Shine ₹500
- Outside Wash ₹200

Taxi/commercial 5- and 7-seater:
- Regular Wash ₹250 only.
Do not invent taxi/commercial foam or wax rates.
PPF, interior cleaning, polishing and detailing remain inspection/enquiry/quote-only until the Owner saves an approved price and scope.

Business hours: 08:30 AM–07:30 PM, Asia/Kolkata.
Business phone: +91 77779 70261.
Business email: primeautoconsult@gmail.com.
Address data has historical variations; do not change the canonical invoice/site address without Owner confirmation.

## Loyalty offer — exact rule
Four fully paid eligible wash invoices earn one free wash. The same customer ID AND same normalized vehicle registration must match. Eligible services: Regular Wash, Foam Wash, Wax & Shine, Outside Wash. Excluded: taxi, commercial, fleet, transport, auto-rickshaw; PPF; interior; polishing; detailing; partial payment; cancellation; refund; complimentary non-loyalty transaction. Do not restore old 5th-visit counting logic.

The 2.21.0 app currently computes loyalty from synchronized invoices and payments and adds an Owner enable/disable setting. This is not yet a server-side atomic ledger. Multi-device simultaneous redemptions can race until a reviewed additive Supabase ledger and atomic RPC are implemented, backfilled and tested. Keep the offer disabled or supervised until then. Never claim atomic or multi-device concurrency safety.

## Phone and registration requirements
Support international customer numbers with their country calling code. Do not force +91 on UAE or other foreign numbers. Keep vehicle registration text and country/jurisdiction; OCR suggestions require staff confirmation where ambiguous. Never overwrite a confirmed plate from uncertain OCR output.

## Data and security
- Existing records, Owner/Member roles, customer accounts, workspace, invoices, payments, vehicles, staff, stock, expenses, bookings and sync blobs are protected.
- No service-role keys, WhatsApp access tokens, API keys, signing keystores, signing passwords or private certificates in Git, source ZIPs, APKs, EXEs or logs.
- Android v52 package updates require a signing certificate matching the already-installed app. Check certificate fingerprint first. A CI debug APK may not update the installed production APK. If the original key is required, store it only as encrypted GitHub Actions secrets and use it in the build runner; never ask the user to paste it into chat.
- The existing production Supabase database was only read during this implementation. Do not run DDL or data mutations there without a tested additive migration and an explicit release plan.

## Features that must be preserved
WashDesk app functionality includes Owner/member access, dashboard, customer CRM, vehicle records, billing/invoices, payments and balances, inventory, staff/payroll, expenses, reports, booking management, native WhatsApp Business PDF sharing, local notifications, scanner/OCR, cloud sync and settings. Avoid replacing `index.html` wholesale; it is a large app file with extensive business logic.

The public booking API remains responsible for live availability and pending request creation. Do not bypass slot validation or present a request as confirmed until staff confirms it.

## Release sequence
1. Inspect the latest branch SHA and every changed file.
2. Run app validation, the PAC release regression script, Deno type checks for every Edge Function, and Windows/Android builds on GitHub Actions.
3. Inspect the workflow output and artifact checksums. CI success is necessary but not sufficient.
4. Deploy Vercel preview from the feature branch; test both root and /booking pages on mobile/desktop.
5. Verify APK package/version/signature and run on actual Android phone; verify EXE on actual Windows laptop.
6. Verify existing Owner login and cloud data; do not uninstall old version or reset account during testing.
7. Complete loyalty edge-case and simultaneous multi-device tests only after an atomic ledger is introduced.
8. Apply an additive Supabase migration only after staging and backup/restore strategy. Do not mutate production by default.
9. Promote/merge/deploy production only after preview, CI and real-device acceptance.

## Files changed in the 2.21.0 branch
- `car-wash-erp/index.html`: new hours default; private 4+1 loyalty calculation and Owner setting.
- `car-wash-erp/website/index.html`: premium hero, 3D mount, quote enquiry service cards, new hours.
- `car-wash-erp/website/booking/index.html`: 3D booking scene, live price guide display, international phone placeholder, separate quote enquiry card, new hours.
- `car-wash-erp/website/pac-3d-scene.js`: lazy procedural Three.js vehicle scene with fallback.
- `car-wash-erp/supabase/functions/booking-api/index.ts`: confirmed price guide, international digit normalization, 08:30–19:30 defaults.
- `car-wash-erp/scripts/pac-release-regression.mjs`: static business-rule checks.
- `car-wash-erp/docs/`: status, owner acceptance checklist and this AI handover.

## Do not claim complete until
- GitHub workflow success is confirmed for the exact branch commit.
- APK and EXE artifacts are produced and their hashes are recorded.
- Android signing compatibility is confirmed.
- Vercel preview is READY and both website routes render.
- Existing Owner login, data visibility, PDF download/share and cloud-sync tests pass on real devices.
- Production Supabase loyalty safety is resolved before multi-device automated reward redemption.
