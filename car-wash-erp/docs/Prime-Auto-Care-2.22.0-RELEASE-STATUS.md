PRIME AUTO CARE / WASHDESK 2.22.1 — RELEASE STATUS
Updated: 16 December 2026
Candidate branch: update/prime-auto-care-premium-3d-release
Exact tested commit and workflow run: recorded in START-HERE.txt for this package.

IMPLEMENTED IN SOURCE
- Existing WashDesk application and production Supabase workspace retained. No destructive reset or customer-row rewrite was performed.
- Public website and booking page use the same pinned CC0 generic SUV GLB, Three.js GLTFLoader, MeshoptDecoder and KTX2Loader.
- Vehicle can be rotated horizontally by pointer/touch. Scroll controls the dirty, foam, rinse and polished reveal stages.
- Reduced-motion, data-saver, WebGL, CDN and model-load fallbacks are present.
- Customer-facing service catalogue includes regular wash, foam wash, outside wash, wax & shine, Engine Cleaning, Interior Cleaning and Cutter Polish.
- Engine Cleaning, Interior Cleaning and Cutter Polish use enquiry/inspection/quote handling until Owner-approved rates and durations are configured.
- Existing live booking API and Pending-until-staff-confirmed wording are retained.
- Default business hours: 08:30 AM–07:30 PM, Asia/Kolkata.
- International phone normalization and India/UAE/generic plate suggestions are implemented; staff confirmation remains required for OCR.

CONFIRMED PRICE GUIDE
Private 5-seater: Regular ₹250; Foam ₹350; Wax & Shine ₹450; Outside Wash ₹150.
Private 7-seater/SUV: Regular ₹300; Foam ₹400; Wax & Shine ₹500; Outside Wash ₹200.
Taxi/commercial 5- and 7-seater: Regular Wash ₹250 only.
Do not invent additional rates or durations.

BUILD STATUS
- The exact successful GitHub Actions run and tested commit are recorded in START-HERE.txt.
- Windows NSIS installer, Android APK, booking/Google Reviews backend type-check, and source/release-package jobs must all be successful in that exact run.
- The current candidate run completed all four jobs successfully.
- This proves CI compilation and static checks only; it does not prove physical-device acceptance.
- This proves CI compilation and static checks only; it does not prove physical-device acceptance.

PREVIEW STATUS
- Current preview website: https://prime-auto-care-j2fdwmqdb-mz03200786-2785s-projects.vercel.app/
- Current preview booking page: https://prime-auto-care-j2fdwmqdb-mz03200786-2785s-projects.vercel.app/booking/
- Both pages returned HTTP 200; the shared 3D scene script also returned HTTP 200. The preview is a static source-file deployment of the website files, not a Git-linked deployment.
- Vercel Git-source deployment currently fails with git_info_fail. Until that integration is repaired, future website source changes require a new explicit preview deployment.
- The preview is not production. Do not change production aliases. Owner must still test the 3D rendering and booking flow on desktop and phone.

DATA AND RELEASE SAFETY
- No production data reset, workspace replacement or destructive migration was performed by this candidate.
- Android package ID is com.washdesk.carwash.v53. CI output is debug-signed because the original production keystore was not supplied. Do not install over an existing app or uninstall the old app based on this build.
- v53 has a separate local storage sandbox. Verify Owner login, cloud sync and backup; unsynced offline-only records do not automatically migrate.
- Existing Windows userData must be preserved and checked on the business laptop.

OPEN ACCEPTANCE GATES
- Physical Android and Windows acceptance, including all modules and four-phone/laptop sync.
- Invoice and outstanding PDF pagination, save/download and repeat WhatsApp Business sharing on the real handset.
- WhatsApp recipient routing and attachment behavior; official Cloud API automation credentials/webhooks are not configured, so no automated delivery claim is allowed.
- Atomic server-side loyalty redemption ledger; concurrent multi-device redemption is not guaranteed safe.
- Canonical business address confirmation.
- Real-world international phone and plate OCR tests.
- Live GLB loading and fallbacks on desktop and mobile.
- Supabase leaked-password protection should be enabled in Auth settings.
- Offline Business Assistant is deterministic and read-only; a local open-source generative model remains a separate integration task.

RELEASE DECISION
This is a build-successful candidate, not a production-approved release. Do not merge, promote, replace the installed app, or alter production aliases until the open gates are tested and the Owner approves.