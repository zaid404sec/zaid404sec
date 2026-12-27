# PRIME AUTO CARE — IMPLEMENTATION STATUS

**Status date:** 28 December 2026 (Asia/Kolkata)  
**Repository:** `zaid404sec/zaid404sec`  
**Pull request:** [#129 — Draft: Prime Auto Care end-to-end implementation continuation](https://github.com/zaid404sec/zaid404sec/pull/129)  
**Working branch:** `work/pac-complete-implementation-20261227`  
**Latest inspected application-source commit:** `3f2843abdfbc6168e2c1fe4a0bfde674ad25fc52`  
**Checklist evidence-refresh commit:** `b7dfd0f404e3f80a20aa608bae6c75d2556bc97d`  
**App version:** `2.22.8`  
**Android package:** `com.washdesk.carwash.v53`  
**Release decision:** **NOT READY — candidate artifacts only.** PR remains Draft, open and unmerged.

This file was added as a documentation-only continuation after the inspected application-source commit. It does not claim additional application code or runtime acceptance beyond the evidence below.

## 1. Current-head CI evidence

The application-source commit `3f2843abdfbc6168e2c1fe4a0bfde674ad25fc52` has two verified successful GitHub Actions runs:

- [Build WashDesk Installers #1175](https://github.com/zaid404sec/zaid404sec/actions/runs/52141378598) — all jobs completed successfully:
  - Windows EXE installer and portable EXE packaging.
  - Android app validation, APK generation and package/version verification.
  - Supabase Edge Function type checks and read-only public booking config/availability smoke test.
  - Source archive, handover and full release package creation.
- [Prime Auto Care Public Website Checks #229](https://github.com/zaid404sec/zaid404sec/actions/runs/52141378600) — 3D website source regression and read-only public booking availability smoke test passed.

The PR description had stale text claiming that the current head had not yet produced matching CI. The live Actions records above supersede that stale statement.

## 2. Downloaded artifact evidence

GitHub artifact archive digests (SHA-256) from run #1175:

| Artifact | GitHub artifact SHA-256 |
|---|---|
| Android APK ZIP | `c2b142fe27e9b1ebcf7c258ddf0fb31d291468a92260461fedfefd2e6d19e99d` |
| Windows installer ZIP | `eb0ee3c5a3a23d42f0bd88c87f26b6336d6cacc5fbe45890fad50a64d1b6ef3b` |
| Windows EXE part 1 ZIP | `dcf58a6e2f98b07c3d923717b9ba40ce228b311ecfffca8f4744f89c4620c108` |
| Windows EXE part 2 ZIP | `f2adba84b5bb26cc582851a89ad48210605d880f1acffcdb139ab62bda48474c` |
| Project source ZIP | `b45edf583af18e413c22d611d11ab685b5fbbe52c2372cf7d9a54fdc73e1dc01` |
| Complete handover ZIP | `6a4a5f0f4689578f015052cb4a5d524b370e5f52103525836ffa00758976ec94` |
| Full release package ZIP | `2d428d59317c94c4763bf04cdf5205ed77eaf4845591fe0b3b87b623d9c4ded2` |

The Android, Windows installer and source artifact ZIPs were downloaded in this session, passed ZIP integrity tests and their SHA-256 checksums matched the GitHub artifact digests. Extracted binary checksums:

- APK: `dd804bb2fa319b5daed9c334bfe0cf0ad710b38a8a768621cbd7254b9af180b7`
- Windows setup EXE: `71393ee8aeef04b2aa8caf59c94dc66c16a8e2d73472c9315122710e48470315`

### Signing and install safety

- APK manifest: package `com.washdesk.carwash.v53`, versionCode `22208`, versionName `2.22.8`.
- APK certificate: generic Android Debug signer; certificate SHA-256 fingerprint `89b4f2676e18baef149a64978c1d47eb69585a9f939378a491fa691b8251ae93`.
- The original production Android signing certificate has not been verified against the installed business app. **Do not uninstall the existing application or attempt to install this APK as an in-place update.**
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

The 365-item checklist is at `car-wash-erp/docs/Prime-Auto-Care-2.22.8-365-ITEM-OWNER-ACCEPTANCE-CHECKLIST.md`.

- 365 total acceptance rows.
- 4 YES (previously evidenced checks).
- 361 NO (not yet accepted).
- Latest CI evidence and artifact hashes are refreshed in the checklist snapshot dated 28 December 2026.
- No NO row was converted to YES merely because compilation or static source tests passed.

## 8. Actions deliberately not performed

- PR #129 was not merged or marked ready.
- No production Supabase migration or Edge Function deployment.
- No production RLS changes or business data edits.
- No Vercel production promotion/alias change.
- No WhatsApp/Instagram/marketing messages were sent.
- No FCM closed-app delivery or physical device UAT was claimed.

## 9. Exact next implementation sequence

1. Re-fetch PR #129 current head and inspect any CI triggered by the documentation refresh.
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
