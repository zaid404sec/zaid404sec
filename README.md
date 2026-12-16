# PRIME AUTO CARE / WASHDESK 2.22.0 — release candidate

- Source repository: https://github.com/zaid404sec/zaid404sec
- Release branch: `update/prime-auto-care-premium-3d-release`
- Pull request: https://github.com/zaid404sec/zaid404sec/pull/120
- App version: `2.22.0`
- Android application ID: `com.washdesk.carwash.v52`

## 2.22.0 update
- Public website adds a scroll-led dusty-arrival → foam-wash → clean-finish story.
- Public website and booking page share a custom, lazy-loaded procedural pearl-white SUV Three.js scene.
- WashDesk dashboard gains a lightweight CSS 3D automotive treatment. Forms, billing and tables remain data-first.
- Existing booking API, live availability and pending-confirmation flow are preserved.
- Confirmed hours: 08:30 AM–07:30 PM, Asia/Kolkata.
- Confirmed private-car and taxi/commercial rate guide is documented in the AI handover.
- Four fully paid eligible washes earn one free wash for the same customer and normalized vehicle registration; taxi/commercial/fleet is excluded.

## Current website preview
- Home: https://prime-auto-care-25wbkqphx-mz03200786-2785s-projects.vercel.app/
- Booking: https://prime-auto-care-25wbkqphx-mz03200786-2785s-projects.vercel.app/booking/

These are preview URLs. The existing production domain remains unchanged until owner acceptance.

## Handover documents
- Full AI handover: `car-wash-erp/docs/AI-HANDOVER-2.22.0.md`
- Release status: `car-wash-erp/docs/Prime-Auto-Care-2.22.0-RELEASE-STATUS.md`
- Owner test checklist: `car-wash-erp/docs/Prime-Auto-Care-2.22.0-OWNER-TEST-CHECKLIST.md`
- Setup/status text: `car-wash-erp/docs/Prime-Auto-Care-2.22.0-SETUP-AND-STATUS.txt`

## Release blockers — read before installing or promoting
- Android CI defaults to debug signing while encrypted original-keystore secrets are absent. Do not overwrite an installed app until the certificate is confirmed compatible.
- Four paid + one free reward is calculated from synchronized invoices; it is not yet an atomic server-side ledger. Concurrent redemptions on multiple devices can race.
- Physical Android/Windows install, existing Owner login, four-phone/laptop sync, PDF and WhatsApp acceptance remain outstanding.
- Invoice reference PDF shows a mostly blank second page; PDF pagination still needs correction and verification.
- Address variations remain unresolved; do not silently change invoice/site address.
- International phone and plate handling requires real end-to-end tests.
- Production Supabase data and account records have not been reset or rewritten.
- No production Vercel alias has been changed.

The 2.22.0 candidate is not considered production-complete until CI artifacts, signing, physical-device checks and production promotion gates are verified.
