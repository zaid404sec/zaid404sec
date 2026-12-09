# Prime Auto Care / WashDesk 2.19.1 — Booking notification stability hotfix

## Reported failure sequence

The Android Business Settings test notification played its test sound, but enabling notifications from the Bookings screen caused the app to close. With Android notification permission still granted, the app could then close again during startup.

## Root cause in 2.19.0 source

The Business Settings test path used Capacitor Local Notifications only. The Bookings enable path additionally called `PushNotifications.register()`. The 2.19.0 notification module also attempted push registration automatically at module startup whenever Android notification permission was already granted. A build without a valid Firebase Android configuration could therefore reach native FCM initialization when Bookings alerts were enabled and again on subsequent cold starts.

## Changes in 2.19.1

- Added `src/push-config.js`, defaulting native Firebase push to disabled.
- Added `scripts/configure-push-build.mjs`. The Android CI build enables native FCM only after parsing the supplied `FIREBASE_GOOGLE_SERVICES_JSON_BASE64` secret and confirming the `com.washdesk.carwash.v39` package.
- Guarded `PushNotifications.register()` behind the generated build-time flag.
- Removed automatic push registration at app startup. FCM registration is attempted only after explicit Bookings notification opt-in and only when the Firebase config was validated for that build.
- Kept Local Notifications, Business Settings test notifications, active-app booking polling, booking alerts and server-side event/token code.
- Bumped the service-worker shell cache to v43 to prevent reuse of a cached pre-fix notification bundle.
- Added validation to fail if the unsafe startup-registration pattern returns or the build-time guard is missing.

## Expected behaviour without Firebase secrets

The app should start normally. The Bookings notification control should retain local notification permission and active-app booking notifications should continue using the local-notification/polling path. The app may report that Firebase setup is required for background/closed-app push. It must not invoke the native FCM registration API in a build without the validated Firebase Android configuration.

## Verification boundary

CI can validate the source guard, bundled JavaScript, APK compilation, Windows installer and source packaging. A real handset test is still required to verify that the user's Android device opens, accepts Bookings notification permission, schedules a local booking alert and reopens after force-close. Android vendor battery restrictions and OS force-stop behaviour are not proven by CI.

No Supabase tables, business records, Owner roles, device permissions, booking status rules, payroll, invoices or customer data are changed by this hotfix.
