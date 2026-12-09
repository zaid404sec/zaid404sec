## CURRENT HOTFIX — 2.20.2 WHATSAPP PDF HANDOFF

Owner supplied a screenshot and a 36-second recording showing that 2.20.1 saves invoice/outstanding PDFs, but fails when opening the WhatsApp Business PDF share.

**PR #104:** https://github.com/zaid404sec/zaid404sec/pull/104
**Version:** 2.20.2. Android package ID is `com.washdesk.carwash.v41`, so it installs alongside the existing 2.20.1 v40 app.

**Likely cause corrected:** reuse of the generic `androidx.core.content.FileProvider` class for a second provider authority can collide with Capacitor file/camera plugin provider declarations. 2.20.2 uses an isolated `PrimeAutoCareWhatsAppFileProvider` subclass and a dedicated `.primeautocare.whatsapp.fileprovider` authority. The old error handler had hidden the exception's actual stage; the new native handler logs/returns stage + cause.

Read [RELEASE_2.20.2_STATUS.md](RELEASE_2.20.2_STATUS.md) and [QUICK_REFERENCE_2.20.2.txt](QUICK_REFERENCE_2.20.2.txt) before changing anything.

CI build and the Owner's physical Android test are both required. Test customer outstanding PDF, invoice new/share/re-share, CRM message/reminder and payment confirmation. If PDF still fails, capture the stage-specific toast plus logcat tag `PACWhatsAppShare`. Do not reset Supabase or clear application data.

---

Historical 2.20.1 and earlier notes follow. Newer release/status documents supersede historical notes.

Signing/data safety: CI APK is debug-signed and the original production keystore was not supplied. Do not expect an in-place update over v40. v41 is a separate package. Keep v40 and verify cloud-synced records/backup before retiring it.
