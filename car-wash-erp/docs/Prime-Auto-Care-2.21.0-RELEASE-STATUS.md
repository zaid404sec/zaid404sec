PRIME AUTO CARE / WASHDESK 2.21.0 — RELEASE STATUS

This file reports the current branch implementation. It does not claim that GitHub CI, a device build, or production deployment has passed.

SOURCE CHANGES ON THE RELEASE BRANCH
- Existing WashDesk application updated in place. No replacement project or destructive database reset.
- Version target: 2.21.0. Android package ID is still com.washdesk.carwash.v52 to preserve the current identity.
- New public website: premium black/gold design, procedural Three.js car hero scene, responsive layout, reduced-motion/data-saver/WebGL fallbacks, wash services plus separate quote enquiries.
- New booking page: same 3D scene, original live booking flow retained, pending confirmation safety wording retained, live slots continue to come from the existing booking API, and the approved wash-rate guide is displayed.
- Owner settings include an enable/disable control for the private 4 paid + 1 free offer.
- App loyalty calculation now counts fully paid eligible wash invoices for the same customer and normalized registration. Only Regular Wash, Foam Wash, Wax & Shine and Outside Wash are eligible.
- Taxi/commercial/fleet/transport vehicles are excluded. Partial payments, cancelled/refunded/complimentary invoices and non-wash work do not earn progress.
- Booking API returns only the confirmed rate values and leaves quote-only services unpriced.
- New-workspace/default hours are 08:30–19:30, Asia/Kolkata.

CONFIRMED WASH PRICES
Private 5-seater: Regular ₹250; Foam ₹350; Wax ₹450; Outside ₹150.
Private 7-seater / SUV: Regular ₹300; Foam ₹400; Wax ₹500; Outside ₹200.
Taxi / commercial 5- and 7-seater: Regular ₹250 only.
PPF, interior cleaning, polishing and detailing are inspection/enquiry/quote-only until the Owner sets prices. Do not invent prices.

LIVE SYSTEM SAFETY
- The connected Supabase project is an existing production database with workspaces, members, booking records, notification records and WashDesk sync data.
- Existing Supabase booking settings already read 08:30–19:30. They were not changed by this branch.
- No production Supabase migration, SQL write, customer-data rewrite or role/account reset was performed.
- Existing site address variants in source and invoice material have not been silently reconciled. Confirm the canonical address in Owner settings before changing invoices or published address data.

KNOWN RELEASE GATES
1. GitHub Actions must pass for the exact branch commit. The build output is not yet a verified downloadable release until the workflow artifacts exist.
2. The current Android app ID is com.washdesk.carwash.v52. An APK can update an installed copy only when its signing certificate matches. The attached 2.20.13 delivery did not include the production keystore. The CI fallback can make a debug APK, but it must not be assumed signature-compatible with the previous app.
3. Android in-place release signing needs the original matching keystore configured through GitHub Actions encrypted secrets. Never upload the keystore, alias/passwords, or Supabase secrets into source control or chat.
4. The new loyalty calculation is presently based on the app's synchronized invoice/payment state. It is NOT yet backed by an atomic server-side loyalty ledger. Concurrent redemptions from several devices must be tested and made transaction-safe before the offer is relied on across multiple devices.
5. Physical Android installation, Owner login, four-phone/laptop sync, invoice/outstanding PDF download, WhatsApp Business file sharing, Windows launch, and real booking submission still require acceptance testing.
6. Production aliases, Vercel production deployment, and live Supabase schema remain unchanged. A preview/CI result is not a production launch.

BRANCH
update/prime-auto-care-premium-3d-release

RELEASE WARNING
Do not uninstall the current WashDesk app, create a new workspace, reset Owner credentials, or replace business data while testing. First install only a verified build, sign in to the existing Owner account, and confirm that the existing synced customers, vehicles, invoices, payments, staff, inventory and bookings are visible.
