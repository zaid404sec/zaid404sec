# Release 2.19.1 — booking notification stability hotfix

Status: implementation committed to the hotfix branch; release validation pending.

- Existing main baseline: 2.19.0, Android application ID `com.washdesk.carwash.v38`.
- Branch: `fix/booking-notification-crash-2.19.1`.
- Scope: guard native Firebase registration in Builds without a validated Firebase Android configuration; remove automatic startup registration; keep local booking alerts and current app functionality.
- CI workflow: `.github/workflows/build-installers.yml`; Android push gate is generated from the GitHub secret `FIREBASE_GOOGLE_SERVICES_JSON_BASE64` before the notification bundle is built.
- Regression validation ensures that no push registration runs automatically at startup and that the build-time gate is present.
- Service worker shell cache is incremented to v43.
- No database migration, Supabase data reset, Owner-role change, booking decision-policy change or payroll/invoice data mutation is part of this hotfix.
- Do not claim physical handset acceptance until the target Android phone has been tested with notification permission enabled, Bookings alerts enabled, a booking notification received, and a cold relaunch completed.

The CI release workflow also emits `NOTIFICATION-STABILITY-CONFIRMATION.txt` with each full release package.
