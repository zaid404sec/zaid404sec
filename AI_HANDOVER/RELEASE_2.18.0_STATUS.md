# Prime Auto Care / WashDesk 2.18.0 — Release candidate status

Date: 9 December 2026 (Asia/Kolkata)
Branch: `fix/2.18.0-scanner-desktop-crm-notifications`
Base: `main` at 2.17.0 commit `f474791eb0e690b838db1586c891d7cf4b42f341`

## Changes in this candidate

- Android vehicle scan: replace unsupported `Camera.takePhoto()` with Capacitor Camera `getPhoto()`, allow camera or gallery selection, and pass the native local image path to ML Kit text recognition.
- Windows desktop packaging: explicitly include `bookings.bundle.js` and `vehicle-scanner.bundle.js`, which the app's HTML loads at startup. Electron's main process opens the business-manager `index.html`, not the public booking website.
- CRM: provide an offline smart WhatsApp draft if the remote free AI provider is not configured or unavailable. If the server-side free AI key is available, try it first. Never auto-send messages.
- Customer receivables: add a simple WhatsApp share action from Customer → View → Share outstanding bills on WhatsApp. It lists only unpaid invoice balances, with bill number, date, vehicle, bill amount, paid amount, balance and total outstanding. The customer must review and press Send.
- WhatsApp: on Android, try WhatsApp Business first; fall back to the normal WhatsApp handler if Business is unavailable.
- Notifications: generate a short original three-note chime during the Android build and assign it to versioned booking and opening-reminder channels. Existing Android notification channels are immutable, so channel IDs were versioned.
- Cache: increment offline shell cache to v41.
- App version: 2.18.0; Android package ID `com.washdesk.carwash.v37` so the CI debug-signed build installs beside older packages.

## Not yet verified / required configuration

- FCM remote push for a fully closed Android app is not configured in the repository or current project state. No Firebase `google-services.json`, FCM service-account credential, or token-registration endpoint exists in the current source. The branded local sound does not solve closed-app push by itself. Do not claim closed-app delivery until Firebase/FCM is configured and tested on the owner's phone.
- The original Android production signing key was not supplied. The CI APK is debug-signed and uses v37; it is a side-by-side test install, not an in-place upgrade.
- Vercel direct deployment was previously rate-limited. Website and booking source already contain responsive glass/3D motion and a booking success overlay; public production deployment must be verified separately.
- Android camera/gallery OCR, WhatsApp Business routing, Windows installer startup/login, desktop notifications, and the sound must be manually tested on real devices after CI succeeds.
- AI provider is optional: CRM fallback works offline. Remote generation still needs the server-side OpenRouter free-tier key stored in Supabase Vault; do not put keys in the app or source.

## Data protection

No production database reset or destructive migration is included. Preserve the existing Supabase workspace, customer, vehicle, invoice, payment, stock, staff and payroll records. Keep the existing installed app until v37 is signed/paired and data continuity has been verified.

## Acceptance checks

- `npm run validate`
- Android APK build
- Windows NSIS installer build
- Supabase Edge Function type check
- Full source/handover/release ZIP packaging
- Manual phone/laptop acceptance tests listed above
