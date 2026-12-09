# Prime Auto Care / WashDesk — AI Handover Entry Point

**Current release candidate: 2.20.2 — WhatsApp Business PDF share hotfix with safe v41 side-by-side installation.**

Owner evidence: in the installed 2.20.1 v40 APK, invoice and outstanding PDFs saved to Downloads but failed during the WhatsApp Business PDF handoff. 2.20.2 isolates its FileProvider class/authority and provides stage-specific native diagnostics.

Read [AI_HANDOVER/RELEASE_2.20.2_STATUS.md](AI_HANDOVER/RELEASE_2.20.2_STATUS.md) and [AI_HANDOVER/QUICK_REFERENCE_2.20.2.txt](AI_HANDOVER/QUICK_REFERENCE_2.20.2.txt) first. They contain the likely provider-collision cause, native plugin, testing scope, build evidence and required device acceptance.

Current hotfix branch: `fix/2.20.2-v41-safe-side-by-side-install`. Follow-up PR #105 will update the Android application ID to `com.washdesk.carwash.v41` so it installs beside the existing v40 application.

Important: CI APKs are debug-signed and the original production signing keystore was not supplied. Do not assume an in-place update over v40. Keep v40 installed while v41 is tested. v41 has a separate local storage sandbox; synced records should return through the existing Owner account/cloud workspace, but unsynced offline-only records do not migrate automatically. Verify data and backup before retiring v40.

Preserve all existing business data. Never reset Supabase, create a new workspace, clear the v40 app data, or uninstall v40 as a troubleshooting shortcut.