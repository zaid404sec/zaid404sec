## CURRENT RELEASE — 2.20.1 WHATSAPP BUSINESS FIX

**Status:** merged into `main`; post-merge CI passed on 9 December 2026.

- Pull request #103: https://github.com/zaid404sec/zaid404sec/pull/103
- Main commit: `048c6a7b0bac5b804c2ec459e5e608d6b52a9bbf`
- Successful workflow: [48382324963, attempt 2](https://github.com/zaid404sec/zaid404sec/actions/runs/48382324963)
- All four jobs passed: Android APK/native plugin compile, Windows EXE installer, backend type-check, full source/handover/release packaging.
- Android package ID: `com.washdesk.carwash.v40`; install beside v39/older app versions.

**Read these first:** [QUICK_REFERENCE_2.20.1.txt](QUICK_REFERENCE_2.20.1.txt) for the concise AI context and [RELEASE_2.20.1_STATUS.md](RELEASE_2.20.1_STATUS.md) for technical details, root cause, affected buttons, verification evidence and the Owner handset acceptance checklist.

### WhatsApp Business actions

- Owner sender account: +91 77779 70261, signed into WhatsApp Business (`com.whatsapp.w4b`).
- Recipient: customer's saved number.
- New invoice, invoice repeat-share, outstanding PDF, CRM reminders/follow-ups and payment confirmations are wired through the native WhatsApp Business plugin.
- Text uses explicit Click-to-Chat. PDF uses Android ACTION_SEND/FileProvider and an undocumented WhatsApp `jid` hint; WhatsApp may ignore this hint for a first-ever chat. Owner checks and presses Send.

### Device acceptance still required

Automated CI builds passed, but the Owner's actual Android handset has not been physically acceptance-tested. Keep the old app, install v40 side-by-side, verify existing cloud records and test all six WhatsApp entry paths with a consenting test customer. Do not reset Supabase or create a new workspace.

### Previous stable 2.20.0 baseline

- December payroll remains: Tushar INR 15,000 monthly; Lalo INR 15,000 monthly; Shiv INR 350 daily from 1 December 2026. November base rates are preserved.
- Production website and booking page are live: https://prime-auto-care-sigma.vercel.app/ and https://prime-auto-care-sigma.vercel.app/booking/.

Historical notes follow; the release status and quick reference above supersede earlier version/status details wherever they conflict.