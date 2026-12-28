# PRIME AUTO CARE / WASHDESK 2.22.8 — CURRENT DEVELOPER HANDOVER

**Updated:** 28 December 2026 (Asia/Kolkata)  
**Canonical repository:** https://github.com/zaid404sec/zaid404sec  
**Implementation PR:** https://github.com/zaid404sec/zaid404sec/pull/129  
**Working branch:** `work/pac-complete-implementation-20261227`  
**Latest PR head at writing:** `0f6017afeb5661e4795e9d6dabfde2ec37186ec2`  
**Latest code/test fix commit:** `b52f82a8acbc00deb9edb51515a75eee4bd1debb`  
**Application:** 2.22.8  
**Android package:** `com.washdesk.carwash.v53`

## 1. Continuation rule

Continue the existing PR #129 branch. Do not restart the project, create another repository, replace newer source with old archives, reset production Supabase, force-push or discard commits. The project architecture remains HTML/CSS/modular JavaScript, Capacitor Android and Electron Windows. This is not a React/TSX app.

The existing 365-row acceptance list and the new 555-row PAC work order use overlapping identifier strings but are distinct lists. Always prefix the old list with `Legacy-365`; do not conflate them.

## 2. Exact project status

- Latest PR head at writing: `0f6017afeb5661e4795e9d6dabfde2ec37186ec2`.
- PR remains **Open / Draft / Unmerged**.
- New 555-item PAC audit: **66 YES / 489 NO (11.9%)**.
- Existing 365-item acceptance list: **4 YES / 361 NO** after checking the four specific evidence rows again; other test rows remain NO.
- The 360-item “Complete Final Release Verification & Tracking Checklist” and original first ERP requirements PDF were not found in the accessible Library/current conversation or inspected repository search. PAC-018 remains NO. Keep the 360-item crosswalk blocked until the exact source file is received.
- The owner-supplied invoice and outstanding statement PDF samples have not been located; exact visual template matching stays NO.
- [555 PAC implementation audit](PAC_IMPLEMENTATION_AUDIT_2026-12-28.md)
- [Legacy-365 crosswalk](PAC_365_CROSSWALK_2026-12-28.md)
- [Missing legacy-source blocker](LEGACY_360_CROSSWALK_BLOCKER.md)
- [Owner UAT plan for a later test window](OWNER_UAT_PLAN_2026-12-28.md)
- [Implementation status](../IMPLEMENTATION_STATUS.md)

## 3. Latest implementation slice

### Private loyalty 5+1
The new private-customer reward threshold is five fully paid eligible washes plus one free wash. New invoice records store `loyaltyRequiredPaidWashes: 5`; settings and current customer messaging are 5+1. PDF/details wording is dynamic based on the invoice's recorded threshold so an older invoice lacking that field retains the historic 4+1 explanation. Taxi/commercial and non-wash invoice exclusions remain.

Commits include:
- `1a0fdf6f8e24f2e8e92d3ba7718b2b0bf165d814` — app threshold and saved rule snapshot.
- `5cd5f3745537696142aff66e0d924ee1beeded45` — source validator 5+1 check.
- `8ff1d89da22ff0b25358e606388e638b035a2f74` — PAC release regression.
- `43c518194363d247fd61b05a0a2814bb3d380641` and `b52f82a8acbc00deb9edb51515a75eee4bd1debb` — test assertion ordering and stale 4+1 expectation corrections.

Do not mark PAC-528/529 YES until the latest Android regression run succeeds.

### Customer-level outstanding collections
The additive migration `car-wash-erp/supabase/migrations/20261227000200_customer_level_outstanding_collections.sql` adds an Owner-only collection history/header and uses existing invoice payment rows within canonical `washdesk_sync` for each allocation. It has idempotency and concurrent-owner snapshot locking. It must not create a second editable invoice balance source.

A hard release gate now executes before any DDL and requires same-session:
- `app.pac_verified_backup_sha256` (64 hex chars),
- `app.pac_staging_validation_sha256` (64 hex chars),
- `app.pac_backup_restore_verified = YES`,
- `app.pac_owner_approval_reference` (valid non-placeholder approval reference).

Missing values raise `PAC_RELEASE_GATE_BLOCKED` before table/function creation. Do not remove or bypass this gate. It is not a claim that the backup, restore, staging test or Owner approval actually exists.

## 4. Latest CI evidence at this handover time

- Public website / booking workflow [52224303879](https://github.com/zaid404sec/zaid404sec/actions/runs/52224303879) passed. The workflow performs source regression and read-only public booking availability/config checks.
- Installer workflow [52224303941](https://github.com/zaid404sec/zaid404sec/actions/runs/52224303941): Android APK job passed; backend type-check/read-only booking smoke job passed; Windows job was still building a portable fallback at the latest poll. Do not use or link any artifact until the complete source/release job passes.
- Earlier Android attempts failed on newly changed regression harness lines, not on the app validation stage; stale assertions were corrected and this current run is the required proof gate.
- Local `npm ci` in this runtime failed with npm registry DNS `EAI_AGAIN`. A temporary local esbuild transpile shim was used for a supporting source validation run. Official GitHub Actions performs the normal dependency install; its current successful Android job is stronger evidence than the local shim.

## 5. Production environment: read-only audit only

### Vercel
Project `prime-auto-care`, ID `prj_TDEAylEd55OPJKN7oXgI7IoEFNAP`, serves:
- https://prime-auto-care-sigma.vercel.app/
- https://prime-auto-care-sigma.vercel.app/booking/

The production alias still points to older branch `work/pac-uiux-full-redesign-20261219`, commit `d3de566a568340fb58600e4a92dfc635e0efaefa`. Latest ready deployment inspected also belongs to that older branch at `d754940f5d4c609b6e131c671ffe2e2566b32576`. No PR #129 preview was verified. Vercel Git deployment context reported no linked projects/origin connections. Do not replace the production alias until project/source linkage and an isolated preview are verified.

### Supabase
Production project `jkjudmkqaebrgllemris`, Postgres 17.11, healthy. Read-only checks found:
- Existing `washdesk_invoice_idempotency` table exists.
- `washdesk_customer_payment_transactions`, `marketing_leads` and `agent_activity_logs` do not exist in production.
- Latest production migration is `20261219124654 pac_atomic_invoice_commit_prod_20261219`.
- Production `lead-capture` and `agent-webhook` Edge Functions are absent.
- Existing 37 public tables and active booking/review/communication/backup functions remain.
- Separate staging project `yhoontzxjndajxxyljxa` is paused/inactive.

No production rows/schema/policies/functions were changed. The customer collection, service-name and AI CRM migrations are not applied.

## 6. Signing and artifact cautions

- Android CI currently produces a debug-signed APK when the original keystore secrets are absent. Package ID is `com.washdesk.carwash.v53`, versionCode `22208`, versionName `2.22.8`. Do not install over an existing v53 installation until certificate match is proven. Never ask owner to uninstall the business app.
- Windows installer is currently unsigned unless the code-signing certificate is separately provisioned. Record this clearly.
- Only artifact files from one fully successful CI run may be grouped. Record PR head SHA separately from CI checkout SHA (PR workflows can check out a synthetic merge commit), run ID, package IDs, sizes and both ZIP/binary SHA-256 values.
- Do not claim physical Android/Windows acceptance, closed-app FCM, WhatsApp provider delivery, invoice template match, production deployment or production migration from source tests alone.

## 7. Immediate next steps

1. Complete current workflow 52224303941; fix any remaining Windows/Android/release package problem and rerun on latest code.
2. Correct `.github/workflows/build-installers.yml`: remove the stale 2.22.3 docs and old preview URLs, copy current audit/status/acceptance/crosswalk/blocker/UAT docs, and emit a `RELEASE-MANIFEST.json` with PR/head/base/checkout/run/package/checksum data before making `SHA256SUMS.txt`.
3. Rebuild; download only artifacts from the successful same-run bundle and verify inner/outer ZIP and binary checksums.
4. Continue source-level NO queue on invoice/payment, bookings, staff, inventory, purchase, expenses, reporting, CRM and backend authorization. Use isolated synthetic test data.
5. Resolve active staging and backup/restore; no production migration until reviewed and owner-approved.
6. Resolve Vercel project linkage and deploy a PR #129 preview only; no production alias promotion.
7. Once implementation and build gates are substantially complete, provide the Owner UAT plan. Do not request testing before that point.

**Do not merge or mark PR #129 ready. Keep it Draft/Open until all hard release gates and owner approvals are satisfied.**
