# Prime Auto Care / WashDesk 2.22.3 — Release Candidate Status

**Classification: Built candidate; not production-approved**  
**Date:** 19 December 2026  
**Canonical source:** [zaid404sec/zaid404sec](https://github.com/zaid404sec/zaid404sec)  
**Working branch:** `work/prime-auto-care-2.22.3-release`  
**App source path:** `car-wash-erp/`

## Verified GitHub source and CI

- Both connected GitHub accounts are accessible. The original populated source is owned by the primary account, `zaid404sec/zaid404sec`. The second repo `primeautoconsult-ai/prime-auto-care-nova` contains only its initial 22-byte README commit and no application source.
- Production `main` baseline inspected: `aa2d00cb89ebc8f6d99b4b325c2dda541a773eb1`. The 2.22.3 work branch descends from that baseline; main has not been changed.
- The source-validation workflow passed: Node 22, Python asset generation, lockfile-based `npm ci`, prepare-assets, complete app validation, website/booking regression checks, and 3D/native bridge syntax checks.
- App manifest, lockfile root and lockfile version now all agree on `2.22.3`; lockfile version is 3 and `esbuild 0.25.12` is pinned by the lock.
- The first complete Actions build passed all four jobs: Windows NSIS installer, Android APK, read-only Supabase booking/Edge Function checks, and full source/handover packaging. Recovered production Edge Function source files have since been added to the branch and are now included in the backend Deno type-check job; verify the latest run on the branch before using its replacement artifacts.

## Produced Android and Windows candidates

- Android file: `Prime-Auto-Care-2.22.3.apk`; package ID `com.washdesk.carwash.v53`; version `2.22.3`; size 57,786,809 bytes.
- Android SHA-256: `fdeb235c7799a9fb470e1cdd901e88f3c65fdfebd26cfe23d4b41514084241ef`.
- Android signing: debug variant. The original production keystore secrets were not configured in GitHub Actions. Keep the current v52 production app installed; do not treat this APK as a production update.
- Windows file: `Prime-Auto-Care-Setup-2.22.3-x64.exe`; NSIS x64 installer; size 107,708,037 bytes.
- Windows SHA-256: `d436937e04d91c3977119bc9b571b84a88e33096121ee2e94019a307c894bbae`.
- Windows code signing: skipped because no signing certificate was configured. Expect an unsigned-publisher warning and do not claim a trusted publisher identity.
- The combined release package includes the APK, EXE, SHA-256 manifest and owner handover files. The manifest was independently verified against both binaries.

## Supabase reconciliation — release blocker for database work

- Production project `primeautocare`, ref `jkjudmkqaebrgllemris`, region `ap-northeast-2`, status `ACTIVE_HEALTHY`.
- Live migration ledger reports 38 entries, latest `20261216120342 / global_phone_normalization`. Candidate source has 33 SQL files. Its phone-normalization file is named `20261216124500_global_phone_normalization.sql`, so the version identifiers differ. Several live names also do not have a one-to-one filename match.
- Live production has 14 active Edge Functions. The two previously absent source functions `owner-cloud-backup` and `booking-api-nova` have been copied from deployed source into this branch, with credential-literal scanning; no function has been deployed or changed in Supabase by this handover.
- `booking-api-nova` is deployed with `verify_jwt=true` and its `create-public` action returns HTTP 503 pending consent/abuse-prevention controls. Do not point the public booking portal at this action.
- Separate project `prime-auto-care-nova-staging`, ref `yhoontzxjndajxxyljxa`, is `ACTIVE_HEALTHY` but has its own 32-entry migration history and zero Edge Functions. It is not the production workspace.
- Security advisor snapshot: 23 RLS-enabled tables without policies (INFO), 10 authenticated SECURITY DEFINER function warnings, one anonymous-policy warning, and leaked-password protection disabled. Performance advisor also reports 32 unindexed foreign keys and 14 unused indexes. Review each item against the intended server-only/RLS access model; do not apply blanket revokes or grants.
- **No production migration, reset, data edit, Edge Function deployment, or storage operation was performed.** Reconcile SQL lineage and schema before any database write.

## Vercel / website status

- Existing primary Vercel project `prime-auto-care` retains production alias [prime-auto-care-sigma.vercel.app](https://prime-auto-care-sigma.vercel.app/); latest deployment state was READY.
- The second `prime-auto-care-nova` Vercel project had no deployment and no domain.
- No 2.22.3 preview deployment was found for this working branch at inspection time. The production alias was not promoted or changed.

## Remaining release gates

1. Configure the original Android release signing identity through protected GitHub Actions secrets; verify signer fingerprint before any update install.
2. Configure a Windows signing certificate or explicitly distribute the unsigned installer with a warning.
3. Install and test the APK on the Owner's actual Android device and the EXE on a Windows laptop. Verify data continuity and preserve existing installs.
4. Reconcile all 38 live migration records with the 33 repository SQL files, compare actual schema and deployed function source, and complete RLS/security review without modifying production.
5. Prove closed-app FCM delivery and official WhatsApp Cloud API/template delivery end to end. Manual share-sheet behaviour is not proof of provider delivery.
6. Complete PDF visual checks, invoice/outstanding flows, CRM/follow-ups, dashboard drill-downs, AI permissions, backup/restore rehearsal and public booking duplicate/cancel/reschedule tests.
7. Create a Vercel preview from this branch, run browser/3D/booking smoke tests, then seek approval before any production alias promotion.

This is a real build candidate with verified artifacts, not a production release. Preserve the existing app, production database and production website until all gates above pass.
