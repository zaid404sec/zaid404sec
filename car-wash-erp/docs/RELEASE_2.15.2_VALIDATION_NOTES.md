# Prime Auto Care 2.15.2 — Change and Validation Notes

Date: 6 December 2026

## Included code changes

- Staff payroll regular salary now uses recorded attendance only: Present = 1 daily rate, Half Day = 0.5 daily rate, Absent = 0, Unmarked = 0. Daily rate is monthly salary divided by the actual number of calendar days in the selected month.
- Extra-work bonus is displayed separately and is not added to regular salary earned or regular net payable.
- Individual staff statement generation no longer references the extra-work total before it is calculated. Statement rows cover each date in the selected period through today, including Unmarked dates, and include attendance status, daily rate, salary earned, recorded hours, overtime and separate bonus. PDF and Excel exports use this statement data.
- 4+1 loyalty service is disabled for Taxi vehicles in both invoice billing and booking completion. The eligibility check reads the saved vehicle type, so it also excludes existing Taxi records even if an older record has the loyalty flag enabled.
- Vehicle registration entry is normalized to uppercase while typing in billing and public customer booking.
- Remote cloud snapshots are queued on all pages except the passive dashboard. Booking list refreshes clear stale first-load rows, show a loading state, and avoid replacing an open modal. Active invoice, booking, settings and other screens are not replaced by incoming snapshots; pending data is reconciled after leaving the active screen or through an explicit refresh.
- Service definitions can map multiple inventory consumables. Consumption values entered in mL are converted to Litre stock, and g to Kg stock, before inventory deduction. Legacy mappings without a unit continue to use the product's stock unit.
- Daily report separates actual collections from invoice sales/outstanding and splits Cash, UPI and other online receipts. It also separates business operating expenses from personal expenses, shows cash and online expenses/purchases/advances, and calculates cash remaining from today's movements. Opening cash float is intentionally not included in that activity figure.

## Data safety

- No production database migration or destructive reset is part of this release branch.
- Existing business records are not intentionally deleted or reset by these changes.
- Existing cloud Owner identity and authentication configuration are intentionally unchanged pending confirmation of the authoritative Owner email. Historical handover documentation and current source contain different Owner email values; do not alter Supabase Auth users until the business confirms which account is authoritative.
- Keep the existing installation and verify cloud restore and a fresh backup before removing any older app installation.

## Known validation limitations

- CI checks are not a substitute for real-device end-to-end testing on the Infinix Note 60 Pro.
- Camera-based number-plate OCR is not included in this build. Browser camera permission alone does not provide reliable plate recognition; a tested offline OCR engine, native permission flow and manual correction step are required before enabling this feature.
- Closed-app push notifications are not claimed unless Firebase Cloud Messaging is configured and tested. Existing notification behavior remains subject to the current local/in-app notification implementation.
- Liquid-glass styling and responsive layout are retained from the existing app; touch target, keyboard, scroll and modal behavior still require physical-device verification.
- Do not publish this branch as a production release until Android and Windows CI artifacts are produced and the business workflows are checked on a real device.
