# PRIME AUTO CARE / WASHDESK — 2.22.23

**Existing project:** https://github.com/zaid404sec/zaid404sec  
**Implementation PR:** https://github.com/zaid404sec/zaid404sec/pull/129  
**Branch:** `work/pac-complete-implementation-20261227`  
**Current candidate:** 2.22.23  
**Business Android ID:** `com.washdesk.carwash.v53`  
**Super Admin Android ID:** `com.primeautocare.superadmin`

## Latest verified build

GitHub Actions workflow #1883 / run [53304840366](https://github.com/zaid404sec/zaid404sec/actions/runs/53304840366) passed the Business APK, Business Windows x64 installer, Super Admin APK, Super Admin Windows x64 installer, Edge Function type-check and full source/release/handover packaging.

The build contains the purchase-model runtime recovery and PWA cache v58. The separate Admin variant includes an Owner-only UATX Test Centre with a read-only Run Checks action. UATX rollout itself is intentionally pending.

## Downloads / artifacts

The workflow run contains:
- Business Android APK — artifact `18468626422`
- Super Admin Android APK — artifact `18468104717`
- Business Windows installer — artifact `18468458192`
- Super Admin Windows installer — artifact `18467608998`
- Project source ZIP — artifact `18469021283`
- Full release ZIP — artifact `18468587656`
- Complete handover ZIP — artifact `18468247617`

The CI APKs are **DEBUG-signed** because the original production Android keystore is not configured. The Windows installers are **unsigned** because no Authenticode certificate is configured. Treat all binaries as QA candidates; do not install a debug APK over the existing production-signed app.

## Important remaining blockers

- Production customer-collection migration is not applied. Read-only production inspection confirms the collection transaction table and collection/reversal RPCs are missing. Do not retry or claim success for a customer-wide or later invoice receipt until the approved migration is safely installed and verified.
- The SQL release gate requires a real backup SHA-256, verified isolated restore evidence, staging validation SHA-256 and an auditable Owner approval reference. No fake values or gate bypass.
- The Admin app has the working UATX diagnostics option, but the entire A-to-Z Admin requirements are not yet implemented/physically accepted. See `AI_HANDOVER/OWNER_ADMIN_CONTROL_CENTRE_REQUIREMENTS_2027-01-02.md`.
- Physical Android/Windows Owner UAT, production signing and external provider activation (Firebase/WhatsApp/Google/Meta) remain pending.
- PR #129 remains open, draft and unmerged. No production database migration or business-data write occurred.

## Existing website

- Main site: https://prime-auto-care-sigma.vercel.app/
- Customer booking: https://prime-auto-care-sigma.vercel.app/booking/

The Google Search Console HTML verification file is publicly available, but the Owner must still complete the Verify action inside Search Console. Verification does not guarantee ranking or leads.

## Release safety

Preserve the existing Business app and its data. Do not uninstall, clear app data or replace the production-signed app with a debug build. Use a separate test device for the 2.22.23 QA APKs. Keep production migration and promotion blocked until the documented safety gates and Owner acceptance pass.
