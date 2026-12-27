# Prime Auto Care — focused website visual correction (20 Dec 2026)

## Changes in this patch
- Public hero heading and emphasized word use high-contrast white/mint text with a stronger dark overlay on desktop and mobile.
- Service cards have more compact, content-led heights to remove the large empty areas shown in the mobile recording.
- The broken/blank WebGL wash-transformation panel is replaced with an accessible interactive finish preview for Regular Wash, Foam Wash, and Wax & Shine.
- Selecting a service updates the explanatory copy and the booking link query string. The booking form already reads the `service` query parameter and preselects the selected service.

## Existing workflows left in place
- Existing public booking links, quick wash planner, WhatsApp enquiry form, Google review feed, contact and map links.
- Customer booking form, live public-config and availability calls, duplicate-submit protection, booking creation endpoint and Pending confirmation flow.
- No Supabase schema/data or notification workflow edits.

## Verification boundaries
Automated source regression and GitHub workflow checks are required before production publish. No live booking is created by this visual change. The real customer booking-create + notification path still requires a separately approved end-to-end test.
