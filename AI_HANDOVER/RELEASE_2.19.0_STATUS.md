# Prime Auto Care / WashDesk 2.19.0 — implementation status

Implementation branch: `release/2.19.0-booking-animation-fcm`

Base release: 2.18.0, commit `81c1872a4bfede69198ef0bf8d7170e0e933f70a`.

## Implemented in source

- Customer booking success modal now has an animated parked-car → jump → drive-away scene with moving road markings, rotating wheels, a dark-gold success accent and a delayed booking-reference reveal.
- Existing duplicate-submission handling, booking reference and `PENDING` confirmation wording are retained. A request is not shown as an appointment confirmation before Owner confirmation.
- Android app version advanced to 2.19.0 and package ID `com.washdesk.carwash.v38` so the new debug-signed build installs side-by-side. Keep the older app installed until data continuity is checked.
- Capacitor Push Notifications token registration and foreground/deep-link event hooks added. Tokens are sent to the booking API only after the existing cloud workspace session is available.
- Booking API can send FCM HTTP v1 notification messages to the verified workspace Owner and active, authorised booking-alert devices for new, confirmed, rejected and cancelled booking events.
- Revoking booking-device access also revokes that user's active push tokens. Push receipt itself never changes booking status or decision permissions.
- New token registry is additive and server-only: `pac_booking_push_tokens`, with RLS enabled, browser/anonymous grants revoked and an `auth_user_id` foreign-key index. The migration and index were applied to the existing Supabase project on 09 December 2026. Existing business, booking, payroll and invoice data were not reset or rewritten.
- Offline CRM drafts now use saved customer/invoice facts and deterministic built-in language rules when remote AI is unavailable. The app does not bundle or claim to run a local large language model. Messages remain drafts; a person reviews and sends.
- Offline shell cache advanced to v42. Validation assertions cover the booking animation, push registration, server-only token storage and offline CRM behaviour.

## External configuration still required

- Firebase Android app registration for `com.washdesk.carwash.v38`.
- GitHub Actions secret `FIREBASE_GOOGLE_SERVICES_JSON_BASE64` with that Firebase app's google-services.json.
- Supabase Edge Function secrets `FIREBASE_SERVICE_ACCOUNT_JSON` and `FIREBASE_PROJECT_ID` (the latter can be read from the service-account JSON if omitted).
- Deploy the updated Supabase `booking-api` Edge Function after those secrets are configured.
- End-to-end tests on the actual Owner Android handset and an authorised staff phone, including app background/closed state and device revocation.

Until Firebase configuration is present and actual-device tests pass, do not describe closed-app push as operational. Android force-stop is not guaranteed to deliver pushes until the app is manually launched again.

## Not in this implementation

- Windows background Web Push and a Windows OCR engine are not added here.
- The animated customer car is a lightweight perspective/SVG/CSS 3D-style scene, not a downloaded photorealistic 3D/GLB vehicle model. It is intentionally replaceable when the Owner supplies a preferred design.
- No Firebase/service-account credentials, Supabase service-role keys, Owner passwords or Android signing keystores are included in the source or build artifacts.

## Release safety

- No new Supabase workspace was created.
- No old bookings, invoices, payroll, staff, attendance or accounting rows were reset.
- Existing Owner-only Accept/Reject checks and pending-confirmation flow remain authoritative.
- Keep the old APK installed while testing v38 and confirm the same cloud business records are visible before uninstalling any previous version.
