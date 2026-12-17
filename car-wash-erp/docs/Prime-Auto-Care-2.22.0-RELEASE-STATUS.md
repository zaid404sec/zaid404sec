PRIME AUTO CARE / WASHDESK 2.22.1 — RELEASE STATUS
Updated: 17 December 2026
Candidate branch: feature/prime-auto-care-v53-backup-agent
Pull request: https://github.com/zaid404sec/zaid404sec/pull/125
Exact tested commit SHA and successful workflow run URL: generated in START-HERE.txt by the successful build that produced this package.
Preview deployment: https://prime-auto-care-8747bifwk-mz03200786-2785s-projects.vercel.app/

IMPLEMENTED IN SOURCE
- Existing WashDesk application and production Supabase workspace retained. No destructive reset or customer-row rewrite was performed.
- Public website and booking page use the same pinned CC0 generic SUV GLB, Three.js GLTFLoader, MeshoptDecoder and KTX2Loader.
- Vehicle rotation is implemented for pointer/touch input. Scroll controls dirty, foam, rinse and polished reveal stages.
- Reduced-motion, data-saver, WebGL, CDN and model-load fallbacks are present in source.
- Customer-facing service catalogue includes regular wash, foam wash, outside wash, wax & shine, Engine Cleaning, Interior Cleaning and Cutter Polish.
- Engine Cleaning, Interior Cleaning and Cutter Polish use enquiry/inspection/quote handling until Owner-approved rates and durations are configured.
- Existing booking API and Pending-until-staff-confirmed workflow are retained.
- Default business hours: 08:30 AM–07:30 PM, Asia/Kolkata.
- International phone normalization and India/UAE/generic plate suggestions are implemented; staff confirmation remains required for OCR.
- Device-level backup now has a versioned JSON envelope, SHA-256 validation and a safety snapshot before restoring. The app labels it as a device backup and discloses its scope.

CONFIRMED PRICE GUIDE
Private 5-seater: Regular ₹250; Foam ₹350; Wax & Shine ₹450; Outside Wash ₹150.
Private 7-seater/SUV: Regular ₹300; Foam ₹400; Wax & Shine ₹500; Outside Wash ₹200.
Taxi/commercial 5- and 7-seater: Regular Wash ₹250 only.
Do not invent additional rates or durations.

BUILD AND AUTOMATED VALIDATION
- All four jobs in the matching successful run listed in START-HERE.txt passed: Android APK, Windows EXE installer, Google Reviews/booking Edge Function type-check, and source/handover/full-release packaging.
- Application validation and backup/release regression scripts passed as part of the Android build job.
- SHA-256 for every file listed in the packaged release manifest was checked after download and matched.
- Android signing variant for this run is DEBUG. This APK is a separate test build, not a compatible update to an existing production install.
- CI proves compilation and automated/static regression checks only. It does not prove real-device acceptance, booking availability in live use, or physical 3D performance.

PREVIEW AND PRODUCTION
- New preview deployment is READY at https://prime-auto-care-8747bifwk-mz03200786-2785s-projects.vercel.app/
- Preview booking route: https://prime-auto-care-8747bifwk-mz03200786-2785s-projects.vercel.app/booking/
- Shared 3D script: https://prime-auto-care-8747bifwk-mz03200786-2785s-projects.vercel.app/pac-3d-scene.js
- This preview was created from the current branch's three website files only. Vercel reported deployment READY. Browser-level route and real-device visual acceptance remain outstanding.
- Existing public aliases remain unchanged: https://prime-auto-care-sigma.vercel.app/ and https://prime-auto-care-sigma.vercel.app/booking/
- Do not assign production aliases or promote this preview until desktop/mobile, booking, 3D and owner acceptance checks pass.

DATA AND RELEASE SAFETY
- No production data reset, workspace replacement or destructive migration was performed by this candidate.
- Android package ID is com.washdesk.carwash.v53. The original production signing keystore was not supplied; this CI APK is debug-signed. Do not install over an existing app or uninstall the old app.
- v53 has a separate local storage sandbox. Verify Owner login, cloud sync and a fresh backup; unsynced offline-only records from the older app do not automatically migrate.
- Existing Windows userData must be preserved and checked on the business laptop.
- In-app export is a device-level JSON backup only. It does NOT export every cloud workspace table, Supabase Auth identities, Vault secrets, provider tokens, storage attachments, or all system/configuration tables. Full owner-authorized cloud workspace export and cross-database restore are not implemented.
- No production DB migration or production restore was run.

OPEN ACCEPTANCE AND IMPLEMENTATION GATES
- Full cloud workspace backup/export plus dry-run and transactional restore into another/new database, with safe owner/user remapping, attachments manifest and secret exclusion.
- Physical Android and Windows acceptance, including all modules, data continuity, app resume and four-phone/laptop sync.
- Invoice/outstanding PDF pagination, save/download and repeat WhatsApp Business attachment/recipient checks on the real handset.
- Official WhatsApp Cloud API credentials, templates, webhook callbacks and delivery-state verification; current sharing remains user-confirmed/manual.
- Atomic server-side loyalty redemption ledger with idempotency, reversal and concurrency protection.
- Gemini secret provisioning and live generateContent test; current code is a server-side text-generation integration, not yet a tool-using, permission-scoped business agent.
- Firebase credentials for closed-app Android push.
- Canonical address confirmation and real-world international phone/plate OCR tests.
- Desktop/mobile 3D load, touch/mouse rotation, scroll-stage, reduced-motion, data-saver and WebGL fallback acceptance.
- Supabase Auth leaked-password protection should be enabled in project settings.
- Real booking form submission and pending-to-staff-confirmed workflow acceptance on the deployed preview.

RELEASE DECISION
This is a CI-build-successful delivery candidate, not a fully requirements-complete or production-approved release. Do not merge/promote, replace installed apps, run a cloud restore, or alter production aliases until the listed gates are implemented and/or owner-tested.

CLOUD PORTABILITY IDENTITY MAPPING — MIGRATION VERIFIED
- Read-only inspection found one workspace, 48 workspace members, one role='owner' membership and two member-owned washdesk_sync snapshots.
- The stored workspace owner_auth_user_id is intentionally different from the primary email/password Owner login. The migration 20261121102050_prime_auto_care_single_owner_login_20261121.sql explicitly says the primary verified account is made the Owner while the canonical owner UUID and business data snapshot are not moved. The follow-up migration 20261121102515_disable_legacy_anonymous_owner_login_20261121.sql preserves the legacy UUID as the canonical snapshot key.
- washdesk_merge_sync resolves the canonical owner UUID from the authenticated user's Owner membership and writes the shared payload under that UUID. Therefore, these two identities must remain distinct in any future portable export/import; do not merge their records or rewrite the owner pointer.
- This is an intentional legacy compatibility design, not proof of data corruption. No production rows or permissions were changed.
- Cloud export/import still requires a tested identity map, attachment handling, secret exclusion, dry-run and transactional rollback in a separate target Supabase project.

MASTER-BOOK GAP AUDIT — NOT YET IMPLEMENTED
The application build does not satisfy every feature in the Master Product Requirements. Source inspection identified these missing or incomplete product areas:
- Service enquiry operations: this release does not include a complete quote approval, job-stage, optional photo-evidence, quality-check and handover workflow for interior cleaning, engine cleaning, car polishing and cutter polish.
- Public customer chatbot: no production website chatbot with approved service knowledge, live availability, pending-booking confirmation and human handoff.
- Automation Centre: no complete rules/queue/retry/quiet-hours/frequency-cap/opt-out engine covering booking reminders, service due, outstanding balances, reviews and consent-based campaigns with provider-confirmed delivery.
- Vehicle OCR/ANPR: no tested India/UAE/global plate recognition pipeline with confidence scores; manual entry remains the dependable path.
- Internal AI agent: current offline assistant is read-only and Gemini is text-generation only; permission-scoped business tools, approvals and audit logging are not complete.
- Production WhatsApp API automation and message-delivery webhooks are not configured.
- Full cloud export/import and cross-project restore are not implemented.
These areas must remain explicitly marked BLOCKED/NOT IMPLEMENTED until source code and the acceptance evidence exist.
