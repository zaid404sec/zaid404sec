# PRIME AUTO CARE / WASHDESK - AI HANDOVER 2.22.1

## Mission and repository rules
Continue the existing repository `zaid404sec/zaid404sec`, app root `car-wash-erp/`. Work on the release branch `update/prime-auto-care-premium-3d-release`. Do not replace the app, reset workspaces, delete or overwrite business records, or change account roles.

## Release identity
- Version: 2.22.1
- Android application ID: `com.washdesk.carwash.v53`
- Windows: existing WashDesk Electron application and user data directory
- Public site: `car-wash-erp/website/index.html`
- Booking site: `car-wash-erp/website/booking/index.html`
- Custom 3D site scene: `car-wash-erp/website/pac-3d-scene.js`
- App source: `car-wash-erp/index.html`

## 2.22.1 design changes
- Public website adds a scroll-led wash story: dirty arrival, foam/wash, finished shine.
- The reusable Three.js scene loads a pinned generic mid-size SUV GLB (44,605 triangles, 718 KB) under CC0 1.0 from Tevy, with Meshopt/KTX2 decoding, pearl paint treatment, dirt/foam/rinse effects and full horizontal pointer/touch drag rotation. It is not a manufacturer-branded vehicle scan. The model is fetched from its external host at runtime; fallback behavior must be tested.
- The booking page keeps the matching vehicle scene decorative and does not place it over the booking controls.
- Three.js loads only when a scene becomes visible. Reduced-motion, data-saver, WebGL and CDN failure paths keep the content usable.
- WashDesk dashboard receives a lightweight CSS 3D vehicle treatment. Billing, tables and form pages remain clear and data-first rather than using heavy 3D.

## Confirmed business rules
Hours: 08:30-19:30, Asia/Kolkata.

Private 5-seater: Regular Wash Rs 250; Foam Wash Rs 350; Wax & Shine Rs 450; Outside Wash Rs 150.
Private 7-seater/SUV: Regular Wash Rs 300; Foam Wash Rs 400; Wax & Shine Rs 500; Outside Wash Rs 200.
Taxi/commercial 5- and 7-seater: Regular Wash Rs 250 only. Do not invent other commercial rates.
Interior Cleaning and Cutter Polish are inspection/enquiry/quote-only until the Owner approves rates. Do not invent prices or durations.

Loyalty: 4 fully paid eligible wash invoices earn 1 free wash. Customer ID and normalized registration must both match. Taxi/commercial/fleet/transport, partial payments, cancellations, refunds, complimentary invoices and non-wash services do not earn progress.

## Current preview deployment
The 2.22.1 website preview was uploaded directly to the existing Vercel project from the feature branch after its Git-based deployment request failed because the project is not currently connected to the GitHub repository.
- Preview: https://prime-auto-care-25wbkqphx-mz03200786-2785s-projects.vercel.app/
- Booking: https://prime-auto-care-25wbkqphx-mz03200786-2785s-projects.vercel.app/booking/
- Vercel project ID: `prj_TDEAylEd55OPJKN7oXgI7IoEFNAP`.
- This was a preview deployment. Existing production aliases were not changed.
- If automatic deployments are desired later, link the project to the GitHub repository in Vercel project settings or create a separate Git-linked project; do not delete the existing domain/project or change production aliases during that step.

## Connected services and production safety
- Existing Vercel project: `prime-auto-care`; production domain `https://prime-auto-care-sigma.vercel.app`.
- Existing Supabase project: `jkjudmkqaebrgllemris`.
- Production Supabase stores existing workspaces, members, invoices, bookings, sync and notification data. Do not reset or replace it.
- Current production hours are already 08:30-19:30; no hours rewrite is needed.
- No production Supabase DDL, data mutation, role reset or migration is part of this release.
- Do not change the production Vercel alias until the exact preview commit and owner acceptance have been checked.

## Known limitations / release gates
1. App loyalty derives progress from synchronized invoice/payment data. It is not yet an atomic server-side ledger. Simultaneous reward redemptions across multiple devices can race; do not promise concurrency safety. Keep the feature supervised or disabled until an additive ledger/RPC is staged, backfilled, tested and then deployed.
2. Android CI uses a debug APK if the four encrypted release signing secrets are missing. Debug APK may not update an installed v52 app. The existing production keystore must be configured in GitHub Actions secrets and its certificate fingerprint matched before in-place installation.
3. Physical Android install, Owner login, four-phone/laptop sync, real Windows install, PDF download and WhatsApp Business share still need owner acceptance on actual devices.
4. The supplied invoice PDF had a mostly blank second page. Check and correct the PDF pagination before claiming the invoice issue is resolved.
5. The canonical street address differs between existing source and invoice reference. Do not change published or invoice address until the Owner confirms the canonical address.
6. International phone and plate entry must be tested end-to-end. A placeholder mentioning +971 or digit normalization alone does not prove full country-aware validation/OCR.
7. No WhatsApp or AI provider automation should be represented as unlimited/free. Use official, consent-based channels only.

## Validation sequence
0. Current implementation branch tip: `facacf79c5b3b3bc85c58c417e7be39b1e5088bd` when this handover was authored. Check the branch/PR head before using an archive.
1. Confirm GitHub Actions success on the exact 2.22.1 commit.
2. Inspect artifacts and SHA256 checksums; check APK build variant and signing identity.
3. Deploy the exact commit to a Vercel preview and load both `/` and `/booking/` on desktop and phone.
4. Verify 3D load, reduced-motion, data saver and WebGL fallback; confirm that booking remains usable.
5. Install only a signature-compatible Android build; verify Owner sign-in and existing records without uninstalling the old app or resetting accounts.
6. Verify Windows installer and existing userData workspace.
7. Complete owner testing for billing, invoices, CRM, bookings, inventory, payroll, reports, PDF/WhatsApp and cloud sync.
8. Implement and test the atomic loyalty ledger separately before concurrent redemption is enabled.
9. Promote to production only after preview and owner acceptance.

## Credential handling
Never add service keys, Supabase secrets, WhatsApp tokens, Android keystores, signing passwords or certificates to source control, APK/EXE files, release ZIPs or logs. Android secrets belong only in encrypted GitHub Actions secrets:
- `ANDROID_KEYSTORE_BASE64`
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`

Never ask the Owner to paste these values into chat.

## 16 Dec implementation update — international records and offline assistant
- Customer, booking, WhatsApp and native PDF phone parsing now accepts canonical E.164 digits for international numbers. Plain 10-digit Indian mobile numbers default to +91; all other countries must include their country code. Cloud duplicate detection now canonicalises 00-prefixed international numbers and India local formats. The function-only migration does not rewrite stored customer data.
- Vehicle OCR now recognizes Indian state-coded and Bharat series plates, Dubai/UAE letter-number and number-letter formats, UAE numeric-only plates when an emirate is detected, and generic alphanumeric plate tokens. It returns a jurisdiction hint; staff must manually verify the plate before saving. Registration country/region is stored on vehicle and invoice records.
- The Business Assistant page is a first offline, deterministic, read-only query layer for daily collections/expenses, monthly summaries, outstanding customers, payroll, customer/vehicle lookup, follow-up drafts and low stock. It does not send messages or mutate records. It is not a generative LLM; local open-source model integration remains outstanding.
- The unused event-trigger helper rls_auto_enable() has EXECUTE revoked from anon/authenticated. Authenticated workspace RPCs were reviewed for auth.uid() and workspace membership checks. Supabase leaked-password protection remains disabled and must be enabled in Auth settings.
