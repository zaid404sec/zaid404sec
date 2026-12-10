# Prime Auto Care / WashDesk 2.20.4 — Release Status

**Release:** 2.20.4  
**Android package:** `com.washdesk.carwash.v43`  
**Date:** 10 December 2026

## Changes
- Retains the 2.20.3 WhatsApp Business PDF fallback sequence: direct share with JID hint, retry without the hint, then Android system share chooser.
- Keeps the isolated PrimeAutoCareWhatsAppFileProvider subclass, content URI validation, explicit temporary read grant and stage-specific PACWhatsAppShare diagnostics.
- Changes the plate scan flow so one clear candidate is automatically inserted into the registration field. Multiple OCR candidates still require a deliberate selection.
- Keeps plate capture available from Add Vehicle and New Bill on Android.

## Acceptance boundary
GitHub Actions checks source validation and compiles the Android and Windows deliverables. It cannot prove a PDF opens in the installed WhatsApp Business app on the Owner's handset. Owner handset acceptance is required for new invoice, repeat invoice share, outstanding PDF, CRM messages and payment confirmations. Confirm the recipient, PDF and caption before manually sending.

## Install and signing
The CI APK is debug-signed. The original production signing keystore was not supplied, so signature-compatible replacement over an earlier app cannot be guaranteed. v43 is intentionally a new side-by-side package. Keep v42 and older installed, sign in to the existing Owner account, check cloud-synced business data and make a fresh backup before retiring anything. v43 has a separate local app sandbox; offline-only unsynced records do not automatically migrate.

## Data and secret safety
No production Supabase schema or business records are changed by this release. Do not clear app data or reset Supabase. Do not place passwords, service-role keys, OAuth/Meta/Firebase credentials, private SSH keys or signing keystores in source or handover archives. SHA-256 checksums are integrity fingerprints, not signing credentials.

## OCR behaviour
Android uses the native camera/gallery and ML Kit Latin text recognition. A single recognised registration candidate fills the field automatically, while multiple candidates remain selectable and the Owner should check the plate physically before saving. Windows/web retain manual registration entry. The vehicle photo is not embedded in the invoice in this release.
