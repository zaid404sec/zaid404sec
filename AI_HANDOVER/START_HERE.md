## CURRENT HOTFIX — VERSION 2.20.2 WHATSAPP PDF HANDOFF

Owner supplied a screenshot and screen recording showing the 2.20.1 v40 APK saved invoice/outstanding PDFs to Downloads but failed when opening the WhatsApp Business PDF share.

Initial PR #104 isolates the native PDF FileProvider, grants read permission to WhatsApp Business, verifies the content URI and exposes the stage-specific Android exception. It merged to main.

**Safe-install follow-up PR #105:** https://github.com/zaid404sec/zaid404sec/pull/105 (pending). Branch `fix/2.20.2-v41-safe-side-by-side-install` uses Android package ID `com.washdesk.carwash.v41` so the new APK installs beside existing v40.

CI APKs are debug-signed and the original production keystore was not supplied; Android cannot be assumed to accept the APK as an in-place update over v40. Keep v40 installed. v41 uses separate local app storage: sign in with the existing Owner account, verify cloud-synced data and backup, and note that unsynced offline-only records do not migrate automatically. Do not reset Supabase or clear v40 app data.

Read [RELEASE_2.20.2_STATUS.md](RELEASE_2.20.2_STATUS.md) and [QUICK_REFERENCE_2.20.2.txt](QUICK_REFERENCE_2.20.2.txt) before making changes. The actual Owner Android handset must still test outstanding PDF, invoice save/share/re-share, CRM and payment paths.