# Prime Auto Care — WashDesk 2.16.0 Starter Guide

## What this package is

This is an update to the existing Prime Auto Care WashDesk project, not a replacement app. Existing Supabase workspace records and Owner login are preserved. The confirmed Owner login is primeautoconsult@gmail.com; enter its existing Supabase Auth password in the app. No password or secret is included in this handover.

## First installation and safe test

1. Export a fresh in-app backup from the existing Owner installation.
2. Keep the current app installed. The CI APK is debug-signed; without the original production signing key it may not install over a differently signed production APK.
3. Install the new APK alongside the existing build.
4. Sign in using the confirmed Owner account. Do not use staff pairing to restore the full Owner business app.
5. Confirm the Dashboard, invoices, customers, vehicles, bookings, staff, attendance, advances, expenses and stock appear from the existing shared workspace.
6. Do not enter test transactions in the live business workspace. Use the documented regression tests or a separate test workspace.
7. Test billing and the invoice share sheet using a non-customer test record where possible. Select WhatsApp manually and inspect the PDF attachment/message before sending.
8. Use Scan Plate on Android. Check all characters before saving. If OCR is uncertain, edit the field or type the plate manually.
9. Keep the previous app and backup until the new build and existing records have been checked on the phone and manager laptop.

## Payroll rules in 2.16.0

- Payroll begins from November 2026 (configured month-level go-live).
- Present = 100%; Half Day = 50%; Absent and Unmarked = 0%.
- Daily salary rate uses the actual number of calendar days in that month.
- Extra-work bonus is shown separately from regular salary.
- The selected month only includes advances issued by that month's last day.
- Salary payout cannot be negative. Any remaining staff advance is displayed separately.
- Proposed advance recovery is only written when an authorised salary settlement is saved.
- Do not re-enter old balances as new advances. Opening balances require a documented source/date and a reviewed import.

## Invoice sharing

After a bill is saved, the Android share sheet prepares the invoice PDF and message. Choose WhatsApp/WhatsApp Business and the correct customer yourself, inspect the PDF/text and tap Send. The app does not send messages in the background and cannot confirm delivery from the manual share sheet.

## Plate recognition

On Android, tap Scan plate beside the vehicle registration field. The rear camera captures an image and the Latin text recognizer extracts possible Indian registration numbers on-device. Confirm or correct the detected plate before saving. The website and Windows desktop app keep manual entry.

## Current limits

This release does not claim that automatic WhatsApp Cloud API delivery, closed-app push notifications, the CRM pipeline/task/follow-up phase, a complete balanced cashbook/day close, physical startup-logo testing or OCR accuracy on a specific phone has been completed. Review docs/RELEASE_2.16.0_VALIDATION_NOTES.md for the audit, scope and outstanding tests.
