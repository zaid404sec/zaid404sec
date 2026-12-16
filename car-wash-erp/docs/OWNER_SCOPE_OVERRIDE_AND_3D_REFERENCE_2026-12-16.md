# Prime Auto Care — Owner Scope Override and 3D Reference (16 Dec 2026)

This file is the current owner-approved implementation override. It takes precedence over older handover documents where they conflict.

## Current business service scope

The current service catalogue must focus on car washing, interior cleaning and cutter polish. Do not add unconfirmed services, prices or booking durations.

The business scope is car washing and cleaning:
- Regular car wash
- Foam wash
- Wax wash / wax shine
- Exterior wash
- Interior cleaning
- Engine cleaning
- Cutter Polish
- Other owner-configurable wash and cleaning services

Keep historical business records intact. Only the current service catalogue and customer-facing workflows should show currently offered services.

## Owner-confirmed contact and public identity

- Business: PRIME AUTO CARE
- Phone / WhatsApp Business: +91 77779 70261
- Email: primeautoconsult@gmail.com
- Hours: 08:30 AM–07:30 PM, daily
- Public location currently used by the live site: Opp Narmawala Cottage, near Water Lily Apartment, Fulwadi Bharimata Cozway Road, Fulwadi, Surat, Gujarat 395004, India.
- Website: https://prime-auto-care-sigma.vercel.app/
- Booking: https://prime-auto-care-sigma.vercel.app/booking/

The owner supplied the phone and email in the 16 Dec 2026 conversation. Do not expose owner credentials or secrets in client source.

## Confirmed wash prices and loyalty

### Private vehicles
| Vehicle | Regular | Foam | Wax |
|---|---:|---:|---:|
| 5-seater | ₹250 | ₹350 | ₹450 |
| 7-seater | ₹300 | ₹400 | ₹500 |

Outside wash only:
- 5-seater: ₹150
- 7-seater / SUV: ₹200

### Taxi / commercial
- 5-seater: ₹250
- 7-seater: ₹250

### Loyalty
- Four eligible paid washes earn one free wash.
- Private customers only.
- Same customer AND same vehicle/registration required for earning and redemption.
- Taxi, commercial and fleet customers are excluded.
- Non-wash services do not count by default.
- Keep transaction-safe ledger, reversal, idempotency and audit history.

## Latest 3D visual reference: VID_20261215_041736_440.mp4

The owner-uploaded video is a 31.57-second vertical screen recording (1080 × 1920) showing a premium interactive automotive website on a desktop monitor. It is the primary 3D design reference for this implementation.

Observed visual sequence:
1. Large pearl/metallic SUV displayed in a dark, cinematic studio.
2. Intro headline: “BRING IT DIRTY”.
3. Scroll-led reveal / wash progression.
4. Water / swirl visual treatment and a clean, reflective vehicle finish.
5. Warm sunrise / golden studio lighting with a premium final car hero.
6. A polished editorial website presentation with large typography and a restrained layout.

Translate the experience to Prime Auto Care:
- Use a premium SUV / car model with a dark graphite studio and Prime Auto Care black, charcoal and gold palette.
- Build a real-time 3D scene using WebGL / Three.js, not a flattened screenshot, animated GIF, or pre-rendered video.
- Make the vehicle visibly react to scroll: dirty arrival → foam application → rinse / water movement → polished glossy finish.
- Add subtle camera movement, studio lighting, paint reflections, wheel detail, water particles and controlled motion.
- Use a high-quality responsive composition on desktop and mobile.
- Keep booking and contact CTAs functional and always accessible.
- Lazy-load the 3D scene; provide a static branded fallback for unsupported WebGL, data-saver and reduced-motion preferences.
- Avoid blocking form controls, excessive GPU use, and long initial loading.
- Do not copy third-party branding, logos, exact text, or proprietary assets from the reference video.

## Implementation state at this revision

- The website now loads a pinned generic mid-size SUV GLB model (44,605 triangles, 718 KB) under CC0 1.0 from Tevy. Three.js GLTFLoader uses the Meshopt and KTX2 decoders; the paint material is recoloured to a pearl finish where the model material name identifies the body.
- The model supports full horizontal pointer/touch drag rotation. The wash story retains dirt, foam, rinse particles, spray ribbons and a moving polish light sweep.
- Model source: https://tevy.dev/models/suv/v1/lod0.glb. License and model facts: https://tevy.dev/models/suv (CC0 1.0; commercial use and redistribution permitted).
- The homepage hero and booking hero use the clean vehicle presentation; the dedicated transformation section is scroll-controlled. The GLB is fetched from the model host at runtime, so the existing WebGL/CDN/model-load fallback remains important.
- This is source implementation, not proof of deployed production behavior. Run CI, inspect the preview on desktop and mobile, and verify WebGL fallback before release.
- Do not mark the 3D feature complete until the live preview is visually reviewed on real devices.

## Release safety

- Preserve the existing Supabase project, customer data, invoices, payments, bookings, staff, salary history, and app identity.
- Do not reset databases or overwrite production data.
- Verify APK signing compatibility before claiming an in-place Android update.
- Verify the Windows build and Android build from the same source release.
- Test invoice PDF and outstanding PDF on the owner’s actual Android phone; verify WhatsApp Business recipient, attachment and caption before the owner manually presses Send.
- A successful build or WhatsApp launch is not proof that a message was sent.
- Keep real secrets, signing keys, tokens and passwords out of GitHub and delivery ZIPs.
