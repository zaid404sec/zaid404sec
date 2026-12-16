# Prime Auto Care — Immersive 3D Transformation Audit

Date: 16 December 2026
Working branch: `feat/prime-auto-care-immersive-3d`
Production baseline: WashDesk 2.20.13 / Android v52 / PWA cache v54
Baseline commit: `83e1420cb0c74f31b96469953d827704a2e54f60`

## Purpose

Transform the existing Prime Auto Care customer website into a premium, genuinely interactive automotive experience while preserving the live booking flow and the existing WashDesk business system. This is an additive transformation, not a replacement of the ERP or a database reset.

## Source-of-truth inventory

- GitHub repository: `zaid404sec/zaid404sec`, default branch `main`.
- App root: `car-wash-erp/`.
- Public website: `car-wash-erp/website/index.html`.
- Booking portal: `car-wash-erp/website/booking/index.html`.
- Main business app: `car-wash-erp/index.html`.
- Client integrations: `car-wash-erp/src/`.
- Supabase migrations/functions: `car-wash-erp/supabase/`.
- Windows shell: Electron; Android shell: Capacitor.
- Existing Vercel project: `prime-auto-care`, project ID `prj_TDEAylEd55OPJKN7oXgI7IoEFNAP`.
- Existing public URLs: `https://prime-auto-care-sigma.vercel.app/` and `https://prime-auto-care-sigma.vercel.app/booking/`.

## Verified current baseline

- Main release documentation identifies WashDesk 2.20.13, Android package `com.washdesk.carwash.v52`, PWA cache v54 and merged commit `83e1420cb0c74f31b96469953d827704a2e54f60`.
- CI run #698 is documented as passing Android, Windows, backend type-check and release packaging.
- Android v52 invoice/outstanding PDFs use native Android PdfDocument. Actual Infinix NOTE 60 Pro and WhatsApp Business recipient/attachment acceptance is still required.
- The supplied APK is debug-signed; the production signing keystore was not supplied. Do not promise an in-place update over a differently signed installation.
- v52 uses a separate Android local storage sandbox. Keep older versions installed until cloud data and backup are verified.
- Closed-app FCM push is not active without matching Firebase configuration. Automated WhatsApp booking alerts are not enabled without Meta/provider credentials, approved templates and worker configuration.
- The live website currently uses a hand-authored static HTML/CSS page. Its subtle CSS depth/motion is not a real-time 3D vehicle scene. The public page currently lists 08:00–19:00 hours and the Fulwadi/Singapor address variant.
- Existing website source has SEO/social metadata, service sections, booking CTA, Google review area and enquiry flow. Preserve these while improving the experience.
- Booking source is a separate page; do not break its backend availability, pending/confirmed status semantics, or booking API integration.
- The Vercel project is currently reported without a Git-linked repository. Existing production deployment is READY, but the deployment record has no Git commit metadata.

## Visual-reference interpretation

- Supplied automotive reference images establish a luxury showroom direction: graphite/black surfaces, controlled gold/white light, reflective floor, premium vehicle photography, restrained HUD controls and multiple vehicle viewpoints.
- The KTM website video is a product-led, responsive automotive showcase reference. Translate its pacing and hierarchy; do not copy KTM identity, orange palette, motorcycle imagery or text.
- The G-Wagon showcase video supports a cinematic vehicle reveal and lighting direction. Do not copy third-party brand marks or claim that a generic model is a specific Range Rover/G-Wagon.
- The airline/cabin video is not an automotive reference. Use only broad cinematic storytelling ideas.
- Invoice PDF reference uses black/gold brand cues but has weak contrast and a mostly empty second page. Future invoice refresh must improve legibility, page balance and customer/payment hierarchy.

## Confirmed business rules to preserve

- Taxi/commercial 5-seat and 7-seat wash price: ₹250.
- Private 5-seat: regular ₹250, foam ₹350, wax ₹450.
- Private 7-seat: regular ₹300, foam ₹400, wax ₹500.
- Outside wash: 5-seat ₹150; 7-seat/SUV ₹200.
- Loyalty: four eligible paid washes earn one free wash, private customers only, exact same customer AND exact same vehicle/plate. Taxi/commercial/fleet excluded. Voids/refunds reverse ledger events.
- Phone storage must support international E.164 values; never force +91.
- Vehicle plate must preserve original text and jurisdiction; OCR is only a suggestion and staff must confirm it.
- PPF/interior/polishing/detailing prices remain owner-configurable/quote-based unless explicitly approved.
- Conflicting historical hours and business-address variants exist. Do not silently publish a changed canonical value. Keep current public values until Owner settings resolve the conflict.

## Technical direction for the public 3D experience

- Inspect the existing static website before altering its markup, forms or links.
- Keep the critical heading, service copy, booking CTA, contact details and structured metadata as semantic HTML outside the WebGL canvas.
- Use a real glTF/GLB model with documented commercial-use licence; keep model attribution in the project where required.
- Preferred implementation for a static non-React website: Three.js with GLTFLoader, explicit renderer lifecycle/disposal, and a small isolated viewer module. Use React Three Fiber only if the website is intentionally migrated to React/Next.js after a full route/deployment audit.
- Use Blender only when model cleanup, material correction, polygon reduction, texture baking or export validation is actually required; it is not a substitute for a licensed source model.
- 3D interactions should include orbit/drag, zoom, camera presets, reset, selectable vehicle/service presentation and mobile touch controls. Do not imply doors, lights, paint or wheels are interactive unless the underlying GLB nodes/materials support those actions.
- Lazy-load the scene after the semantic hero is visible; use compressed GLB, KTX2/Basis textures where useful, bounded pixel ratio, demand rendering/idle pause, and explicit disposal.
- Provide poster/image fallback for WebGL failure, low-memory devices, reduced-motion preference and data-saving mode. The booking form must remain usable without WebGL.
- Do not add autoplay audio, forced scroll hijacking or perpetual animation.
- Track meaningful events: hero CTA, service selection, booking start/submit/confirmed, WhatsApp click, 3D interaction and WebGL fallback. Never send customer PII to analytics.

## Workstreams

1. Website/booking: premium design system, 3D viewer, responsive layouts, accessibility, SEO, analytics and preserved booking API behavior.
2. WashDesk UI: cohesive luxury design tokens and workflow-first redesign across Android and Windows; no cosmetic change may slow billing or compromise touch/keyboard use.
3. Invoices/statements: consistent logo/brand system, readable line items, totals, paid/partial/due states, multi-page correctness and review QR placement.
4. AI/automation: separate public chatbot from internal role-scoped assistant; official WhatsApp provider adapter; consent, opt-out, quiet hours, retries, idempotency, audit and owner approval gates.
5. Operations: preserve CRM, customer/vehicle history, booking, staff/payroll, inventory, expenses, cashbook, reports and offline/cloud sync.
6. Release: matching source, APK and EXE; build/test evidence; SHA-256; signing compatibility; install guide and future-update handover.

## Release gates

- No production deploy until a preview passes desktop, mobile, booking and accessibility checks.
- No schema reset, destructive migration, customer merge, price change, consent rewrite, workspace reset or Owner credential reset.
- No APK/EXE labelled fully verified without build evidence and real-device/runtime acceptance.
- No in-place Android update claim without signing-certificate continuity proof.
- No WhatsApp sent/delivered claim based only on composer/share-sheet opening or queue status.
- No AI action may issue refunds, change prices/salary, delete data or send bulk marketing without the configured authorization/approval path.
- Record PASS / FAIL / BLOCKED with evidence for each critical acceptance test.
