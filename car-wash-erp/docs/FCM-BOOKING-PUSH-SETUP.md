# Prime Auto Care 2.20.0 — Android booking push setup

This release adds the Capacitor Push Notifications client and a server-side Firebase Cloud Messaging (FCM) HTTP v1 sender. Existing in-app notifications, Supabase Realtime, polling and local-notification fallback remain in place.

## Required Firebase setup

1. In Firebase Console, create or select the Prime Auto Care Firebase project.
2. Add an Android app with the exact application ID: `com.washdesk.carwash.v39`.
3. Download that Android app's `google-services.json`.
4. Encode the file as one base64 string and save it as the GitHub Actions repository secret `FIREBASE_GOOGLE_SERVICES_JSON_BASE64`. The 2.19.1 Android workflow validates it before enabling the native FCM code path, writes it to `android/app/google-services.json`, and checks the package ID before the Gradle build. Without this secret, native FCM registration is disabled; local booking notifications remain available and the app does not call the native Firebase registration API.
5. Enable the Firebase Cloud Messaging API for the Firebase/Google Cloud project.
6. Create a service account with the Firebase Cloud Messaging API Admin role. Store the complete service-account JSON in Supabase Edge Function secrets as `FIREBASE_SERVICE_ACCOUNT_JSON`. Set `FIREBASE_PROJECT_ID` to the Firebase project ID if it is not present in the service-account JSON.
7. Redeploy the Supabase `booking-api` Edge Function after the secrets are set, then install the v39 APK, open Bookings, grant notification permission and sign in/pair with the existing Prime Auto Care workspace. The app does not auto-register FCM at startup; registration is attempted only after the user explicitly enables Bookings alerts and only when this build includes the validated Firebase configuration.

Do not paste either Firebase file or any secret into chat, source control, the APK, ZIP, or app settings. Configure secrets directly in GitHub and Supabase.

## Delivery and permissions

- Tokens are accepted only for the workspace Owner or a device already authorised to receive booking alerts.
- New booking, accepted, rejected and cancelled event notifications use the existing booking event records.
- Push delivery does not accept, reject, acknowledge or otherwise change a booking. The existing Owner-only decision permission remains authoritative.
- Revoking a device through the booking-device access control also revokes its registered push tokens.
- Token rows are stored in `pac_booking_push_tokens`; RLS is enabled and direct grants are restricted to `service_role`.
- Firebase credentials remain server-side. The app stores only the FCM registration token for the authorised device.

## Acceptance test

1. Install the v39 APK side-by-side with the currently installed app. Do not uninstall the older app during testing.
2. Sign in with the existing Owner account and verify the existing workspace data is unchanged.
3. Grant notification permission and keep the app open until the device's push token is registered.
4. Put the app in the background, then submit a new booking from the public customer page.
5. Confirm the Owner and authorised devices receive the OS alert with the booking reference and pending state.
6. Confirm that a staff device without decision authority cannot accept or reject; Owner action still changes status.
7. Test accepted and rejected booking event alerts, sound/channel behaviour, token refresh and device revocation.
8. Repeat after closing and reopening the app. Android force-stop from system settings can suppress delivery until the app is manually launched again; do not claim force-stop delivery.

## Current limitations

- Without the Firebase Android configuration secret at build time, the app does not invoke native FCM registration. Local/in-app notification fallbacks remain available, but remote push to a backgrounded/closed Android app is not active. The server service-account secret is also required for server-side delivery.
- This release does not add Windows background Web Push. Existing browser/Electron desktop notifications continue to depend on the manager app running and notification permission being enabled.
- Android production signing credentials were not supplied. The v39 APK is a side-by-side build; it does not overwrite the existing v37/v35 install.


## 2.20.0 status reminder
The FCM registration gate and server sender remain conditional on the Firebase secrets above. No Firebase credentials are included in this repository or release ZIP. The 2.20.0 build must not be represented as delivering closed-app alerts until the Firebase secrets are configured and the target Android device passes the acceptance test.
