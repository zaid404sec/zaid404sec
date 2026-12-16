PRIME AUTO CARE / WASHDESK 2.22.1 - RELEASE STATUS

SOURCE SCOPE
- Existing WashDesk app retained; no replacement workspace or destructive migration.
- Public website adds a scroll-led dirty -> foam -> clean wash story.
- Public and booking pages share a pinned CC0 generic SUV GLB scene with 360-degree drag rotation and scroll-led dirt/foam/rinse/shine effects.
- WashDesk dashboard includes a lightweight CSS 3D vehicle treatment. Data-entry workflows remain usable without 3D.
- Existing booking API, live slot validation and Pending-until-staff-confirmed wording are retained.
- Default business hours remain 08:30-19:30 Asia/Kolkata.
- 4+1 loyalty logic stays based on eligible fully-paid wash invoices, matching the same customer and normalized registration.

CONFIRMED PRICE GUIDE
Private 5-seater: Regular 250; Foam 350; Wax & Shine 450; Outside 150.
Private 7-seater/SUV: Regular 300; Foam 400; Wax & Shine 500; Outside 200.
Taxi/commercial 5- and 7-seater: Regular 250 only.
Interior Cleaning and Cutter Polish remain inspection/enquiry/quote-only until approved rates and durations are configured.

PREVIEW URLS
- Public: https://prime-auto-care-25wbkqphx-mz03200786-2785s-projects.vercel.app/
- Booking: https://prime-auto-care-25wbkqphx-mz03200786-2785s-projects.vercel.app/booking/
- Both are preview URLs. Production alias remains unchanged.
- Current Vercel project is not linked to the GitHub repository; preview was deployed by direct file upload.

PRODUCTION DATA SAFETY
Existing Supabase project and customer/workspace data are protected. No production table, invoice, payment, booking, workspace, role, notification or sync record was reset or rewritten. No production migration was applied.

BLOCKERS THAT MUST NOT BE HIDDEN
- Loyalty is not protected by an atomic server-side ledger; simultaneous multi-device redemptions can race.
- Android CI is debug-signed when original keystore secrets are absent. This APK cannot be presumed compatible with the installed app.
- Real-phone and Windows-laptop acceptance tests remain owner-side gates.
- PDF sample showed a mostly blank second page; pagination needs separate verification/fix.
- Address canonicalization is still pending Owner confirmation.
- International number and plate handling needs real end-to-end testing.
- Preview must be tested before production deployment/alias promotion.

This file describes the source candidate. It does not itself prove CI, deployment, signing compatibility or physical-device acceptance. Do not mark the release production-complete until all gates are verified.

## 16 Dec update
- International E.164 phone handling is implemented in app, booking API, WhatsApp/native PDF handoff and cloud duplicate checks. India-only local numbers default to +91; other countries must include country code.
- Vehicle OCR covers Indian, Dubai/UAE and generic international plate candidates, returns a jurisdiction hint, and requires staff confirmation. Registration region is retained on vehicle and invoice records.
- Offline Business Assistant tools now calculate daily collections/expenses, monthly summaries, outstanding, payroll, customer lookup, follow-up drafts and low stock from saved data. This first layer is deterministic and read-only, not a generative LLM.
- Physical tests remain required for global number formats, OCR, live GLB loading, app sharing, sync and desktop/mobile layouts.
