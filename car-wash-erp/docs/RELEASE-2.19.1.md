# Prime Auto Care / WashDesk 2.19.1 release notes

Date: 09 December 2026

- Release version: 2.19.1
- Pull request: https://github.com/zaid404sec/zaid404sec/pull/100 (merged)
- Merge commit: 54763fe8a74d4d9b532ac681e86b3f67eae90a46
- PR verification workflow: https://github.com/zaid404sec/zaid404sec/actions/runs/48294575079 (run 551, successful)
- Verified in run 551: Android APK, Windows x64 installer, booking/Google Reviews Edge Function type-check, application source ZIP, complete handover ZIP and full release ZIP.
- Main-branch release packaging was triggered by the merge at https://github.com/zaid404sec/zaid404sec/actions/runs/48295141122 (run 552).

## Notification regression

The 2.19.0 Business Settings test notification used the Local Notifications API. The Bookings notification opt-in additionally invoked the native Firebase Cloud Messaging registration API. 2.19.0 also attempted FCM registration automatically whenever the native notification permission was already granted at startup. The Android CI build did not contain a validated Firebase Android configuration, so the app could enter native FCM initialization without that setup when the user enabled Bookings alerts, then repeat the same path on subsequent launches.

2.19.1 adds a default-off build flag for native FCM, validates the Firebase Android configuration and exact `com.washdesk.carwash.v39` package before enabling it in the build, removes automatic startup registration, and attempts FCM registration only after explicit Bookings opt-in. If Firebase configuration is missing, the native FCM API is not called. Local booking alerts and foreground polling remain available.

The PR workflow log confirms the Firebase Android configuration secret was empty for this build, so the FCM guard was disabled. Background/closed-app push is therefore not active until Firebase Android configuration and the server service-account secret are configured.

## Data continuity and acceptance boundary

No Supabase data migration/reset, business-record mutation, Owner-role change, booking Accept/Reject permission change, payroll/invoice change or website replacement is part of this hotfix. Android package ID remains `com.washdesk.carwash.v39`; the CI APK is debug-signed and side-by-side. Keep the previous production APK installed until the same workspace is verified and a fresh backup is confirmed.

CI success confirms automated source validation and artifact builds. It does not prove physical Android handset acceptance. On-device acceptance is still required: allow OS notifications, enable Bookings alerts, receive a local booking alert, close/reopen the app, and confirm all existing workspace data is intact. Android system force-stop can suppress background delivery until the app is manually launched again.
