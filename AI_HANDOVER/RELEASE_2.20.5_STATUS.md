# Prime Auto Care / WashDesk 2.20.5 — Android Native Bridge Recovery

**Application version:** 2.20.5  
**Android package:** com.washdesk.carwash.v44  
**Date:** 10 December 2026

## Reproduced Owner reports
- 2.20.4 invoice PDF: saved copy exists, but Android reports "WhatsAppBusiness" plugin is not implemented on android.
- 2.20.4 customer outstanding PDF: same underlying PDF handoff route.
- 2.20.4 Scan Plate: Android reports no local image file URI.

## Native plugin injection
2.20.4 registered a PWA service worker inside the Capacitor WebView. Capacitor's Android troubleshooting guide explicitly lists service workers as a cause of native plugin JavaScript code not being injected and the resulting Plugin Not Implemented error. 2.20.5:
- Detects the Android native container using the Capacitor scheme and localhost host, even when the plugin bridge is unavailable.
- Unregisters existing service-worker registrations in the native container.
- Prevents PWA service-worker registration inside native Android/Electron containers.
- Preserves browser PWA caching, updating its cache version to v46.

This is a direct evidence-based root-cause correction. The original screenshot did not include Logcat, so the old runtime registration state was not independently confirmed.

## Invoice and outstanding PDF handoff
Invoice and customer outstanding flows both use the same shareWhatsAppFile function. 2.20.5 retains the dedicated WhatsAppBusiness plugin and adds a native fallback via the already-installed @capgo/capacitor-file-sharer package:
1. Attempt direct custom WhatsApp Business PDF share with customer number and caption.
2. On bridge/intent failure, call FileSharer.share() with the PDF base64, filename, MIME type and caption; Android displays its native share sheet.
3. UI asks the Owner/staff to choose WhatsApp Business, verify the recipient and press Send.
Text-only chats fall back to opening an HTTPS wa.me URL through AppLauncher.

The WhatsApp JID recipient hint is undocumented. First-time customer chats may still show a recipient picker. No silent message sending is implemented.

## Vehicle registration OCR
The Android scanner now prefers Capacitor Camera 8.1+ takePhoto() and chooseFromGallery(), using native MediaResult.uri for ML Kit. It falls back to legacy getPhoto() and Photo.path. URI normalization covers file://, content://, absolute local paths and the Capacitor localhost /_capacitor_file_/ bridge URL; it will not pass arbitrary remote URLs to native OCR. One unambiguous result auto-fills the registration field; multiple candidates remain selectable. The field remains editable. The vehicle photo is not added to the bill.

## Regression validation
The release validator checks:
- Version 2.20.5 and Android package v44.
- FileSharer dependency and fallback wiring.
- Custom WhatsApp plugin registration in MainActivity before BridgeActivity onCreate.
- Native containers unregister/avoid service workers while browser PWA caching remains enabled.
- Invoice and customer outstanding flows both describe the Android share-sheet fallback.
- Current Camera MediaResult API is preferred, with old URI-returning Photo API retained as fallback.
- Single OCR result auto-fills and ambiguous results still require selection.

## Install, signing and data safety
The CI APK is debug-signed because the original production keystore was not supplied. v44 is a new side-by-side package; it cannot be assumed to upgrade v43 in place. Keep v43/v42/older installed. Sign in with the existing Owner account, verify the same cloud workspace and business records, and make a fresh backup before retiring earlier versions. v44 has separate local storage, so offline-only unsynced records from v43 do not migrate automatically.

No Supabase business data/schema reset, Owner identity change, role change, workspace replacement or Vercel deployment is included. Never include passwords, service-role keys, Meta/Firebase tokens, OAuth secrets, SSH keys or Android keystores in artifacts. SHA-256 is a file-integrity checksum, not a signing key.

## Acceptance boundary
CI verifies source contracts, compilation, Windows package, backend type checks and release packaging. It cannot prove WhatsApp Business or camera/gallery behaviour on the Owner's actual handset. Complete the test plan in car-wash-erp/docs/Prime-Auto-Care-2.20.5-SETUP-AND-STATUS.txt before declaring handset acceptance.
