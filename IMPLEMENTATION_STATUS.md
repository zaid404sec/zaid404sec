# PRIME AUTO CARE — IMPLEMENTATION STATUS

**Status date:** 28 December 2026 (Asia/Kolkata)  
**Repository:** `zaid404sec/zaid404sec`  
**Pull request:** [#129 — Draft: Prime Auto Care end-to-end implementation continuation](https://github.com/zaid404sec/zaid404sec/pull/129)  
**Working branch:** `work/pac-complete-implementation-20261227`  
**Latest application-source commit:** `3f2843abdfbc6168e2c1fe4a0bfde674ad25fc52`  
**Latest checklist evidence-refresh commit:** `55380ac1e655074508f0e40f46ff01d0b1a4ef2a`  
**Latest PR branch head at verification:** `55380ac1e655074508f0e40f46ff01d0b1a4ef2a` (documentation-only change after the last successful artifact build)  
**App version:** `2.22.8`  
**Android package:** `com.washdesk.carwash.v53`  
**Release decision:** **NOT READY — candidate artifacts only.** PR remains Draft, open and unmerged.

This file was added as a documentation-only continuation after the inspected application-source commit. It does not claim additional application code or runtime acceptance beyond the evidence below.

## 1. Current implementation and CI evidence

The latest application-source commit remains `3f2843abdfbc6168e2c1fe4a0bfde674ad25fc52`. Later commits updated only the acceptance checklist, PR description and implementation-status documentation; no application source code changed.

The latest verified PR branch head at this status refresh is `55380ac1e655074508f0e40f46ff01d0b1a4ef2a`.

**Last completed full installer build and validation on the same application-source content:** [workflow run 52154346205](https://github.com/zaid404sec/zaid404sec/actions/runs/52154346205), attached to documentation-only head `d8296ce5cb979d08d2e8284b21b66a5d8a043cc5`. All four jobs passed:
- Windows NSIS installer and portable EXE packaging.
- Android validation, APK build and package/version checks.
- Supabase Edge Function type checks and read-only public booking configuration/availability smoke test.
- Project source, complete handover and full release-package assembly.

**Last completed public website check:** [workflow run 52154346212](https://github.com/zaid404sec/zaid404sec/actions/runs/52154346212), also on documentation-only head `d8296ce5cb979d08d2e8284b21b66a5d8a043cc5`. The 3D website source regression and read-only public booking check passed.

The current branch head `55380ac1e655074508f0e40f46ff01d0b1a4ef2a` triggered a further validation cycle:
- [Installer workflow 52155352689](https://github.com/zaid404sec/zaid404sec/actions/runs/52155352689): backend type-check job completed successfully; Android APK and Windows EXE jobs were still running at the latest observation. No failure was reported, but do not count either build as complete yet.
- [Public website workflow 52155352741](https://github.com/zaid404sec/zaid404sec/actions/runs/52155352741): completed successfully.

Accordingly, the binaries listed below are the latest successfully produced artifacts from application-source commit `3f2843a…`, built at documentation-only head `d8296ce…`. The latest source commit is unchanged on head `55380ac…`; a fresh installer run is underway for that exact branch head.

## 2. Downloaded artifact evidence

The following artifacts were downloaded from successful installer workflow run `52154346205` (application-source commit `3f2843a…`, documentation-only head `d8296ce…`). SHA-256 archive digests were returned by GitHub and independently recomputed against the downloaded ZIP archives.

| Artifact | GitHub artifact ZIP SHA-256 |
|---|---|
| Android APK artifact | `51f378950a597ace2346a9c707a4bc8cd4409c960` |
| Windows installer artifact | `4f9543edfdf9cdf4e7eb5b8a2a6e54d229d935ebac1050d70a459d2afd28b9ac` |
| Windows EXE part 1 | `991eb5692e459d23be8c433dffe4378624ccfbef8554d45bfad37fe20ed45eca` |
| Windows EXE part 2 | `0e1f69609418783a683f3eb51382a82bdc42b4075fda81355bfe6d3487fca13a` |
| Project source ZIP | `c63925364bb8df50f25657f46385966b1f87a4e4bc16adae2639aff1e12c08c4` |
| Complete project handover ZIP | `8bc052d8cd19dd75303c760c96b154a3800132bbd2073a6f4b37bd5ee664483d` |
| Full release package artifact | `60841d1b416e91708c5126597a9c03b766c0318cfa58a4e51574c30c90cc0d70` |

The downloaded APK, Windows-installer, project-source, handover and full-release ZIPs passed ZIP integrity tests. The archive hashes for APK, installer and source were independently recomputed and matched GitHub. The nested downloadable full-release ZIP SHA-256 is `cd8272bfe7e6ba58aa87ae8dbc0952d271802780b27be366f00e8bbe8fea023e`.

Extracted binary SHA-256 values:
- APK: `c60f600dae7c0cd1d4e9db2a0dce030aec9c42e36561561305d624092ecc465c`
- Windows setup EXE: `19c84aeaf11a6abe1d3f2417d50b60e2bb7ccd76712ee50775bbc5fce5b819c3`

### Signing and install safety

- APK manifest: package `com.washdesk.carwash.v53`, versionCode `22208`, versionName `2.22.8`.
- APK certificate: generic Android Debug signer; certificate SHA-256 fingerprint `E8:37:7B:15:39:62:69:44:18:1C:9D:C1:8B:E8:07:2C:46:5B:D2:44:9C:77:83:41:A6:1F:13:A2:1F:15:45:CC`.
- The original production Android signing certificate has not been verified against the installed business app. **Do not uninstall the existing application or attempt to install this APK over an existing installation of package `com.washdesk.carwash.v53`.** Use a separate test device/environment only after confirming that this package is not already installed, or wait for the original production signing key.
- Windows installer Authenticode certificate table is empty; it is unsigned and may show an unknown-publisher warning.
- Successful packaging is not proof of installation, runtime operation or business acceptance. Windows installed-package runtime contents have not been independently inspected on a Windows device.

## 3. Source features present in the candidate

The PR contains changes and regression coverage for the following areas; these are source/CI findings, not a blanket declaration of device-tested completion:

- Staff advance recovery validation/submit-lock ordering, date-aware FIFO recovery and dated report reconciliation.
- Inventory archive/restore guards, month-filtered expense view, purchase-credit/payment history, edit/reversal audit and stock-ledger compensation.
- Service display-name migration and rollback, preserving existing service IDs and duplicate Water-Only Wash records; separate quote-required Superbike entry.
- Customer-level outstanding collection migration with Owner-only atomic FIFO/manual allocation, idempotency and reversal audit.
- AI Marketing & CRM source module/bundle, CRM lead capture and server-side Edge Functions, SQL schema draft and three n8n workflow JSON files.
- 3D website source, booking page updates and accessible wash-preview interaction.
- The Additional Work helper build and packaging path remains present. Both `additional-work.bundle.js` and `marketing-crm.bundle.js` were found in the produced APK; Electron packaging configuration includes those bundles.

## 4. Live Vercel deployment status

The Vercel project serving `https://prime-auto-care-sigma.vercel.app/` is `prime-auto-care` in the Primary Vercel account.

- Current production alias points to deployment created from branch `work/pac-uiux-full-redesign-20261219`, commit `d3de566a568340fb58600e4a92dfc635e0efaefa`.
- Latest ready preview inspected also belongs to that older branch, commit `d754940f5d4c609b6e131c671ffe2e2566b32576`.
- No deployment for `work/pac-complete-implementation-20261227` was returned by Vercel.
- Vercel Git deployment context reports no linked Git projects/origin connections for the account. The second account's `prime-auto-care-nova` project has no production domain or deployment and is not the live site.

Therefore the latest PR #129 website source has **not** been deployed or verified live. Do not promote or replace the current production alias until the correct project/root/source linkage and preview are verified.

Known current public URLs:
- Main site: https://prime-auto-care-sigma.vercel.app/
- Booking page: https://prime-auto-care-sigma.vercel.app/booking/

## 5. Live Supabase production status

Active production project: `jkjudmkqaebrgllemris` (`primeautocare`, Postgres 17.11, ACTIVE_HEALTHY).

Read-only checks confirmed:
- Existing WashDesk tables including `washdesk_sync`, `washdesk_workspaces`, `washdesk_workspace_members` and `washdesk_invoice_idempotency` are present.
- `public.marketing_leads`, `public.agent_activity_logs` and `public.pac_customer_collections` are absent.
- Latest production migration history inspected ends with `20261219124654 pac_atomic_invoice_commit_prod_20261219`; the new 2026-12-27 service-name, customer-collection and AI CRM SQL files are not applied.
- Production Edge Function listing does not include the new `lead-capture` or `agent-webhook` functions.
- A separate staging project `yhoontzxjndajxxyljxa` exists but is INACTIVE (paused).

No production database schema, rows, RLS policies or Edge Functions were changed during this verification. Do not activate the paused staging project or modify production without the backup, restore rehearsal and approval gates in the Master Handover.

## 6. External dependencies / acceptance blockers

1. Verified full Owner Cloud Backup archive, SHA-256 and isolated restore rehearsal.
2. Original Android production signing keystore/certificate compatibility and safe update/side-by-side strategy.
3. Windows publisher code-signing certificate.
4. Firebase Android config and server-side service credential; real closed-app FCM tests on Owner and authorized staff devices.
5. Turnstile public key and private lead-capture/agent Edge Function secrets; production lead capture has not been enabled.
6. n8n credentials, local Evolution API test session, approved WhatsApp consent, Meta app/token/permissions. Workflows remain inactive; no live message or Instagram send is claimed.
7. Owner's invoice PDF and outstanding statement PDF samples. No matching sample PDFs were found in the inspected PR source archive. Exact template-match acceptance remains blocked; no replacement sample was invented.
8. Physical Android and Windows installation and full end-to-end business UAT using synthetic test data.
9. Correct PR #129 website preview deployment and desktop/mobile visual acceptance.
10. Customer collection, service-name and AI CRM production migrations remain unapplied pending backup/staging/approval gates.

## 7. Owner acceptance checklist

The 365-item checklist is at `car-wash-erp/docs/Prime-Auto-Care-2.22.8-365-ITEM-OWNER-ACCEPTANCE-CHECKLIST.md`. Its latest evidence snapshot is associated with PR head `55380ac1e655074508f0e40f46ff01d0b1a4ef2a`.

- 365 total acceptance rows.
- 4 YES (previously evidenced checks).
- 361 NO (not yet accepted).
- Latest CI evidence and artifact hashes are refreshed in the checklist snapshot dated 28 December 2026.
- No NO row was converted to YES merely because compilation or static source tests passed.

### Additional isolated source regression runs

The downloaded source archive was extracted and the following focused scripts passed locally:
- `scripts/pac-customer-payment-regression.mjs`
- `scripts/pac-staff-advance-recovery-regression.mjs`
- `scripts/pac-public-website-regression.mjs`
- `scripts/pac-release-regression.mjs`
- `scripts/pac-backup-regression.mjs`

These are source-level regression checks only. They do not prove a physical device install, live Supabase migration, actual payment transaction, FCM delivery or production website deployment.

## 8. Actions deliberately not performed

- PR #129 was not merged or marked ready.
- No production Supabase migration or Edge Function deployment.
- No production RLS changes or business data edits.
- No Vercel production promotion/alias change.
- No WhatsApp/Instagram/marketing messages were sent.
- No FCM closed-app delivery or physical device UAT was claimed.

## 9. Exact next implementation sequence

1. Re-fetch PR #129 current head and confirm completion of Android/Windows jobs in run `52155352689`; download and verify the artifacts built on the latest PR head.
2. Verify a controlled backup and isolated restore before preparing staging migrations.
3. Resolve signing credentials and test-device plan; do not replace the existing installed app.
4. Inspect and complete the remaining app/payment/purchase/expenses/staff/report behaviours against the 365 checklist.
5. Validate customer collection migration and service catalogue migration in an active isolated staging workspace.
6. Configure secure CRM lead capture and FCM diagnostics; keep outbound automation disabled until consent and provider credentials are tested.
7. Establish the correct Vercel repository/project root linkage and deploy a PR #129 preview only; run mobile/desktop functional tests.
8. Compare invoice/outstanding PDFs against Owner samples when available.
9. Rebuild from the latest implementation source commit, verify fresh artifact digests, complete physical UAT, then request distinct Owner approvals for APK install, EXE install and website production deployment.

**Overall release status: NOT READY.**
**APK installation approved: NO.**
**EXE installation approved: NO.**
**Main Website production deployment approved: NO.**
**Booking Website production deployment approved: NO.**
**Overall production release approved: NO.**
