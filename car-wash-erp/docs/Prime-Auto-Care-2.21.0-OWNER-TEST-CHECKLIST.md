PRIME AUTO CARE 2.21.0 — OWNER ACCEPTANCE CHECKLIST

BEFORE INSTALLING
[ ] Wait for the matching GitHub Actions run to show success.
[ ] Download the APK/EXE only from that same successful run.
[ ] Confirm release SHA-256 checksums.
[ ] Keep the currently installed app until the updated app has passed sign-in and data checks.
[ ] Do not reset the Owner account or create a replacement workspace.

ANDROID
[ ] Check APK signing compatibility before trying to update over the existing app.
[ ] Install only after the certificate/package check passes.
[ ] Sign in with the existing Owner account.
[ ] Confirm existing customers, vehicles, invoices, payments, staff, stock and bookings are visible.
[ ] Confirm Business Hours 08:30 AM–07:30 PM.
[ ] Confirm the Owner loyalty switch and 4 paid + 1 free description.
[ ] Test PDF download and WhatsApp Business sharing with a test invoice, verifying recipient and file before pressing Send.
[ ] Test international mobile numbers with country codes (for example +91 and +971).

WINDOWS
[ ] Install and launch the new EXE on the actual business laptop.
[ ] Sign in with the existing Owner account and confirm shared workspace/data.
[ ] Test dashboard, billing, CRM, bookings, staff/payroll, inventory, expenses, reports and exports.
[ ] Verify invoice and outstanding PDFs can be downloaded.

PUBLIC WEBSITE
[ ] Check desktop and mobile layouts.
[ ] Confirm the procedural 3D car renders on a WebGL-capable device.
[ ] Test reduced-motion / data-saver fallback; content and navigation must remain usable.
[ ] Confirm address/phone/hours against the Owner's canonical business profile before production release.
[ ] Confirm quote-only services do not show made-up fixed prices.

BOOKING WEBSITE
[ ] Confirm live slots come from the existing booking API.
[ ] Confirm hours 08:30–19:30.
[ ] Select private 5-seater wash services and compare displayed rates with the confirmed rate card.
[ ] Select private 7-seater / SUV and compare rates.
[ ] Taxi/commercial must show only the confirmed regular wash ₹250 rate; other service prices must remain unpriced.
[ ] Submit one test booking and confirm it remains Pending until staff accepts it.
[ ] Interior Cleaning and Cutter Polish must go through the separate quote/enquiry route, not the wash booking flow.

LOYALTY
[ ] Test four fully paid eligible wash invoices with one customer and the same registration.
[ ] Confirm the next eligible wash is free.
[ ] Test a different customer on the same registration; progress must not mix.
[ ] Test the same customer with a different registration; progress must not mix.
[ ] Test taxi/commercial/fleet and ensure no reward is earned.
[ ] Test partial payment, cancelled invoice, refunded invoice and non-wash service; they must not earn progress.
[ ] Do not test simultaneous multi-device redemption as safe until an atomic server-side ledger is deployed and verified.

KNOWN LIMITATION
The local/synced calculation is not yet transaction-safe for concurrent multi-device redemptions. Keep the loyalty offer disabled or supervised until server-side atomic redemption is implemented and tested.
