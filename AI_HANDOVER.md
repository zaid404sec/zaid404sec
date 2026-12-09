# Prime Auto Care / WashDesk — AI Handover Entry Point

**Current hotfix candidate: 2.20.2 — WhatsApp Business PDF share failure.**

Owner evidence: 2.20.1 could save invoice/outstanding PDF but failed opening the WhatsApp Business PDF share on Android.

Read [AI_HANDOVER/RELEASE_2.20.2_STATUS.md](AI_HANDOVER/RELEASE_2.20.2_STATUS.md) and [AI_HANDOVER/QUICK_REFERENCE_2.20.2.txt](AI_HANDOVER/QUICK_REFERENCE_2.20.2.txt). They document the likely FileProvider collision, dedicated provider implementation, stage-specific diagnostics, unchanged app ID, CI state and handset acceptance checklist.

PR #104: https://github.com/zaid404sec/zaid404sec/pull/104. Repository: https://github.com/zaid404sec/zaid404sec.

Version 2.20.2 retains Android package ID `com.washdesk.carwash.v41` so it updates 2.20.1 in place. Preserve existing app and Supabase business data. Do not reset workspace or clear app data to diagnose Android sharing.

**Install warning:** 2.20.2 uses Android package `com.washdesk.carwash.v41` beside v40. CI debug signing may not match the previous APK signature; keep v40, verify v41 cloud data and backup, and do not assume unsynced local-only records migrate.
