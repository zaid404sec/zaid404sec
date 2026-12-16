# Prime Auto Care — Luxury 3D Transformation Workstream

Status: Audit complete; implementation not yet released.
Branch: feature/prime-auto-care-luxury-3d-experience
Baseline: WashDesk 2.20.13 / Android package com.washdesk.carwash.v52 / PWA cache v54.
Repository: zaid404sec/zaid404sec
Application root: car-wash-erp/

## 1. Verified baseline

- Main branch currently points to 898f49fdcd76aa9e48f51f76e9bb0612bea485fc.
- Release CI run #698 completed successfully on 12 December 2026. Android APK, Windows installer, backend type-check, source package and complete release package jobs all succeeded.
- Release commit documented by the owner is 83e1420cb0c74f31b96469953d827704a2e54f60; the current main branch has a later README-only commit.
- Android package is com.washdesk.carwash.v52. The CI APK is debug-signed; the production keystore was not supplied.
- Existing production Vercel project is prime-auto-care (project ID prj_TDEAylEd55OPJKN7oXgI7IoEFNAP). Latest observed production deployment is READY, created 9 December 2026. The Vercel project context currently reports no linked Git repository, so Git push auto-deployment must not be assumed.
- Existing public routes: https://prime-auto-care-sigma.vercel.app/ and https://prime-auto-care-sigma.vercel.app/booking/
- Public website source: car-wash-erp/website/index.html
- Booking source: car-wash-erp/website/booking/index.html
- Main WashDesk application UI: car-wash-erp/index.html
- App architecture: shared web application packaged with Capacitor for Android and Electron for Windows; Supabase remains the existing shared backend.

## 2. Visual reference interpretation

- Owner's 16 December vehicle-showroom video: premium dark architectural showroom, photorealistic SUV hero, reflective floor, warm architectural lighting, cinematic reveal and dashboard-style information overlays.
- Owner's 13 December KTM website video: product-led hero, large vehicle imagery, immersive 3D showcase/configuration panels, responsive desktop/mobile layouts and editorial transitions. Translate the interaction quality only; do not copy KTM branding, orange palette, text or motorcycle content.
- Owner's 15 December video: editorial typography, refined light/dark surfaces and material-led motion; use as secondary visual inspiration.
- Supplied vehicle images are visual direction, not proof of ownership/licensing for production assets. Obtain approved Prime Auto Care photography or a properly licensed 3D vehicle model before production use.

## 3. Business rules that must remain authoritative

- Taxi/commercial 5-seater and 7-seater wash: ₹250 each.
- Private 5-seater: regular ₹250, foam ₹350, wax ₹450.
- Private 7-seater: regular ₹300, foam ₹400, wax ₹500.
- Outside wash: 5-seater ₹150; 7-seater/SUV ₹200.
- Loyalty: four paid eligible washes earn one free wash; private customers only; exact same customer AND same vehicle/plate. Taxi/commercial/fleet are excluded. Refunds/voids reverse earning; audit ledger and invoice references are mandatory.
- International phone numbers use country calling code and E.164 normalization; do not hardcode +91.
- Preserve original plate string and jurisdiction; OCR is only a suggestion and staff must confirm.
- PPF, interior cleaning, polishing and detailing prices not explicitly confirmed must remain owner-configurable/quote-based.
- Business hours conflict between 08:00–19:00 and 08:30–19:30. Use a single Owner-configurable setting; do not silently choose.
- Business address differs between invoice header/footer and earlier profile notes. Require canonical Owner confirmation before publishing an address change.

## 4. Scope

### Public website
- Luxury black/graphite/gold visual system, cinematic hero and true interactive 3D vehicle presentation.
- Realistic vehicle lighting/materials, orbit/drag interaction, camera presets, responsive controls, lazy loading, reduced-motion support and static poster fallback.
- Services, gallery, PPF quote flow, FAQs, genuine reviews, location/contact, booking conversion and SEO.
- Keep the website usable without WebGL and on constrained mobile devices.

### Booking portal
- Preserve existing backend booking contract and pending/confirmed semantics.
- International phone entry, vehicle/service selection, genuine availability/capacity checks, duplicate submission protection, reschedule/cancel, and separate PPF inspection/quote enquiry.
- No false booking confirmation or invented service pricing.

### WashDesk Android / Windows
- Shared design tokens and consistent premium UI while retaining fast operational workflows.
- Preserve billing, CRM, bookings, vehicles, scanner, loyalty, PPF, staff/payroll, inventory, expenses, cashbook, reports, offline support, permissions and sync.
- Invoice and outstanding PDFs must share a single verified source of financial truth, with branded logo, vehicle/service identity, readable contrast, accurate totals and intentional pagination.
- Maintain manual WhatsApp review/send semantics unless official provider configuration and delivery webhooks are validated.
- AI is read-only by default; financial changes, pricing, refunds, payroll and external messages require explicit authorization/confirmation and audit logs.

## 5. Technical direction

- Preserve the existing app architecture and Supabase backend unless forensic evidence demonstrates a migration is necessary.
- Use a production-quality WebGL scene (Three.js / React Three Fiber only if compatible with the existing build architecture) for the website's primary showroom. Avoid fake CSS-only "3D" being represented as a real model.
- Use an optimized glTF/GLB asset with compressed textures/geometry, progressive loading, device capability checks, dynamic resolution and static image fallback. Do not make 3D a blocking dependency for booking or SEO content.
- Keep the Android/Electron operational UI lightweight; use 3D only where it adds clear value and never in billing-critical flows.
- Server-side validation remains authoritative for rates, booking capacity, loyalty, permissions and financial mutations.
- Never expose Supabase service-role keys, provider tokens, signing keys or workspace pairing secrets in clients or release archives.

## 6. Release safety gates

No production release until:
1. Additive, reviewed changes are implemented on this feature branch.
2. Existing source and data are backed up; no destructive migration or reset is performed.
3. App regression validator and backend type-check pass.
4. Website and booking routes are tested at desktop and mobile breakpoints.
5. WebGL interaction, keyboard/touch controls, reduced motion and fallback are tested.
6. Invoice/outstanding PDFs are visually checked for paid, partial, due, long names, multi-line items and pagination.
7. Android package ID and signing certificate compatibility are checked. Do not claim in-place upgrade unless signing identity matches.
8. Windows installer is built from the same source tag.
9. Real-device Android/WhatsApp Business tests are recorded; CI success alone is not runtime acceptance.
10. Final APK, EXE, complete source/handover package, changelog, test evidence and SHA-256 checksums are published together.

## 7. Explicitly known blockers / external prerequisites

- Production Android signing keystore is not present in the supplied release package; CI output is debug-signed.
- Actual Android and WhatsApp Business acceptance requires the owner's physical device and manual confirmation.
- Closed-app FCM push requires matching Firebase Android configuration and service-account setup.
- Automated WhatsApp Business messaging requires Meta/authorized-provider credentials, approved templates, worker secret and scheduled worker. Do not claim automation is active before verifying all of these.
- Existing Vercel production project is not currently shown as Git-linked; deployment must be explicitly connected or deployed through a verified workflow.
- Canonical opening hours, address and approved production 3D vehicle asset require Owner confirmation before public launch.

## 8. Delivery reporting

Every release report must distinguish:
- Implemented in source
- Automated tests passed
- CI build passed
- Preview deployment verified
- Production deployment verified
- Physical device test passed
- External provider delivery confirmed

Never label an item "complete" merely because it compiles or opens a composer.
