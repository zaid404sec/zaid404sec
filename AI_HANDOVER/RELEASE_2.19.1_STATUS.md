# Release 2.19.1 — booking notification stability hotfix

Status: **Merged into main; PR verification build passed.** Post-merge main-branch package rebuild is tracked separately. Physical Android handset acceptance is still required.

## Source control and CI

- Repository: `zaid404sec/zaid404sec`, branch `main`.
- Pull request: [#100 — WashDesk 2.19.1 Android Bookings notification crash fix](https://github.com/zaid404sec/zaid404sec/pull/100), merged.
- Merge commit: `54763fe8a74d4d9b532ac681e86b3f67eae90a46`.
- PR verification workflow: [Run #551](https://github.com/zaid404sec/zaid404sec/actions/runs/48294575079), completed successfully.
- Verified jobs: Android APK PASS; Windows x64 EXE installer PASS; Google Reviews and Booking Edge Function type-check PASS; source ZIP, complete handover ZIP and combined full release package PASS.
- Android application ID remains `com.washdesk.carwash.v39`; the CI APK uses new package ID v39 and is debug-signed, so it installs beside the existing v38 test app without overwriting it.

## Root cause and code changes

The 2.19.0 Business Settings test used Local Notifications only. The Bookings opt-in path additionally invoked Capacitor `PushNotifications.register()`, and the module also attempted FCM registration automatically on app startup whenever notification permission was already granted. The CI build did not contain a validated Firebase Android configuration, so the native Firebase registration path could be invoked without the required setup.

2.19.1:
- Adds a build-time `NATIVE_PUSH_CONFIGURED` gate, default false.
- Validates the `FIREBASE_GOOGLE_SERVICES_JSON_BASE64` JSON and confirms the Android package is `com.washdesk.carwash.v39` before enabling FCM in that APK build.
- Removes automatic native FCM registration at application startup.
- Attempts FCM registration only after explicit Bookings notification opt-in and only when the build contains the validated Firebase Android configuration.
- Keeps Business Settings test notifications, Local Notifications, foreground booking notifications/polling and the existing server token/event code.
- Increments the offline service-worker shell cache to v43.
- Adds regression validation to prevent accidental reintroduction of startup auto-registration or removal of the build-time gate.

## Current notification configuration

Run #551 logs show `FIREBASE_GOOGLE_SERVICES_JSON_BASE64` was empty, so the FCM build gate was safely disabled. Therefore, 2.19.1 must not invoke the native FCM registration API in this build. Local/foreground booking notifications remain available. Background/closed-app Android push is not active until the Firebase Android config secret is added to GitHub and the Firebase service-account JSON is configured in Supabase Edge Function secrets.

## Data and permission safety

No Supabase migrations, business-data resets, customer/invoice/payment/payroll/advance record changes, Owner identity changes, booking-device permissions, or booking Accept/Reject rules are part of this hotfix. Only the notification client, build configuration, version/cache metadata, validation and handover documentation were changed.

## Remaining acceptance test

On the target Android phone, install 2.19.1 side-by-side, sign in to the existing Owner workspace, allow OS notifications, open Bookings and enable booking alerts, verify that a local alert can be scheduled/received, then close and reopen the app. Confirm that existing invoices, customers, payroll and booking data remain visible. Do not uninstall the previous working version or reset Supabase. Android force-stop may suppress push delivery until the app is manually launched again.

CI success verifies source validation and build outputs only; it does not substitute for this physical handset acceptance test.

The full release workflow emits `NOTIFICATION-STABILITY-CONFIRMATION.txt`.
