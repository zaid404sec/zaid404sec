# CURRENT CANDIDATE — WASHDESK 2.20.6

- PR #109: https://github.com/zaid404sec/zaid404sec/pull/109
- Candidate branch: fix/customer-whatsapp-ocr-2-20-6
- App version: 2.20.6; Android package: com.washdesk.carwash.v45 (debug-signed side-by-side).
- Adds customer-bound WhatsApp PDF handoff, bill-wise outstanding caption, editable customer mobile and stronger split-line Indian plate OCR.
- Generic Android chooser fallback is removed from invoice/outstanding PDF sharing. WhatsApp JID is undocumented and handset acceptance is mandatory.
- Read AI_HANDOVER/RELEASE_2.20.6_STATUS.md and AI_HANDOVER/QUICK_REFERENCE_2.20.6.txt first.
- CI and physical handset acceptance are pending; do not call this a released/verified APK until the main workflow passes.

---
# AI handover — start here

## Current release: Prime Auto Care / WashDesk 2.20.5

The current change set is in branch:
fix/2.20.5-android-plugin-bridge-share-fallback-plate-scan

- App version: **2.20.5**
- Android package ID: com.washdesk.carwash.v44 (side-by-side)
- Owner reproduced 2.20.4 failures: custom WhatsApp plugin not implemented; invoice and outstanding PDFs failed at the same handoff; New Bill Scan Plate returned no usable local image URI.
- 2.20.5 disables and unregisters PWA service workers inside Capacitor native containers. Capacitor's official Android troubleshooting notes that service workers can block plugin code injection and cause Plugin Not Implemented.
- The browser website keeps its PWA service worker; cache version is v46.
- Both invoice PDF and customer outstanding PDF use the same WhatsApp handoff function. Direct WhatsAppBusiness share is attempted first; if unavailable, the already-installed @capgo/capacitor-file-sharer plugin opens Android's share sheet with the PDF and caption.
- Staff must select WhatsApp Business in the chooser if needed, verify the customer, and press Send. No auto-send is implemented.
- Text-only WhatsApp chat uses the native chat plugin first and a wa.me AppLauncher fallback.
- Android Scan Plate now prefers Capacitor Camera 8.1+ takePhoto()/chooseFromGallery() and MediaResult.uri. The older Camera.getPhoto()/Photo.path is the compatibility fallback. ML Kit reads the plate text. One result autofills; multiple candidates still require selection.
- CI cannot prove WhatsApp attachment handoff or camera/gallery OCR on the Owner's handset. Follow the detailed test plan in car-wash-erp/docs/Prime-Auto-Care-2.20.5-SETUP-AND-STATUS.txt.

## Install and data safety

The original production Android signing keystore was not supplied; CI builds are debug-signed. v44 is a new side-by-side package, not a guaranteed signature-compatible in-place update. Keep v43/v42 and older versions installed. Sign in with the existing Owner account, verify the same cloud workspace and records, and make a fresh backup before retiring an older app. v44 has a separate local app-storage sandbox; offline-only records that never synced do not migrate automatically.

Do not reset Supabase, clear older app storage, recreate the Owner, or change workspace roles to solve a local installation or native intent issue. No production Supabase data/schema change or Vercel deployment is part of this patch.

## Read first

1. RELEASE_2.20.5_STATUS.md
2. QUICK_REFERENCE_2.20.5.txt
3. car-wash-erp/docs/Prime-Auto-Care-2.20.5-SETUP-AND-STATUS.txt
4. SAFE_CHANGE_RULES.md
5. PROJECT_INDEX.md

Older release notes are historical context; do not treat their version/status as current.
