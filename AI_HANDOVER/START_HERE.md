# AI handover — start here

## Current release: Prime Auto Care / WashDesk 2.20.4

The current change set is being built from the branch
`fix/2.20.4-whatsapp-plate-autofill-release-integrity` for PR #107.

- App version: **2.20.4**
- Android package ID: `com.washdesk.carwash.v43` (side-by-side)
- Latest scope: layered WhatsApp Business PDF handoff; automatic field insertion for a single clear OCR vehicle-plate result; corrected version/package labels in release packaging.
- The 2.20.3 WhatsApp fallback sequence is retained: direct share with customer JID hint, retry without the hint, then Android share chooser.
- The dedicated `PrimeAutoCareWhatsAppFileProvider` subclass uses a unique authority, temporary read permission and stage-specific PACWhatsAppShare logging.
- Android Scan Plate is available from Add Vehicle and New Bill. A single result inserts immediately; multiple candidates still require selection. Verify the plate before saving.
- CI cannot prove WhatsApp attachment handoff on the Owner's physical phone. Complete the tests in `car-wash-erp/docs/Prime-Auto-Care-2.20.4-SETUP-AND-STATUS.txt`.

## Install and data safety

The original production Android signing keystore was not supplied; CI builds are debug-signed. v43 is a new side-by-side package, not a guaranteed signature-compatible in-place update. Keep all older versions installed. Sign in to the existing Owner account, verify the same cloud workspace and records, and make a fresh backup before retiring an older app. v43 has a separate local app-storage sandbox; offline-only records that never synced do not migrate automatically.

Do not reset Supabase, clear existing app storage, recreate the Owner, or change workspace roles to solve a local installation or WhatsApp intent issue. No production Supabase data/schema change or Vercel deployment is included in 2.20.4.

## Read first

1. [2.20.4 release status](RELEASE_2.20.4_STATUS.md)
2. [2.20.4 quick reference](QUICK_REFERENCE_2.20.4.txt)
3. [Safe change rules](SAFE_CHANGE_RULES.md)
4. [Project index](PROJECT_INDEX.md)
5. [Detailed owner setup and acceptance](../car-wash-erp/docs/Prime-Auto-Care-2.20.4-SETUP-AND-STATUS.txt)

Older release notes remain as historical context; do not treat their release versions or pending PR status as current.
