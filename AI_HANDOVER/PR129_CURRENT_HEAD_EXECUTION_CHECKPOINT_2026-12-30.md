# Prime Auto Care / WashDesk — Current PR #129 Execution Checkpoint

**Project:** PAC-PR129-20261229  
**Checkpoint:** BATCH-006 — Section 18/19 defect verification, release artifacts and source-package correction  
**Checkpoint date:** 30 December 2026 (Asia/Kolkata)  
**Repository:** https://github.com/zaid404sec/zaid404sec  
**PR:** https://github.com/zaid404sec/zaid404sec/pull/129  
**Branch:** `work/pac-complete-implementation-20261227`  
**Base:** `work/prime-auto-care-2.22.3-release`  
**Application:** 2.22.20 · Android package `com.washdesk.carwash.v53` · versionCode 22220

## Exact repository state

- PR #129 was re-queried and remained **Open / Draft / Unmerged**.
- Application-source commit used by the latest completed installer build: `35e7d964934a1797641c2eacdac81e7146905ae1`.
- Two later commits `9ca3d086cec83ea1f5ffccc8132192f5b823223e` and `f7a459d7a65ad89d8c90c1f544a4846886687e59` modify only `.github/workflows/build-installers.yml`; GitHub compare confirms no application source files changed after the tested application-source commit.
- This checkpoint is committed on the existing PR branch. Always query the live PR head before the next batch.

## Verified CI runs

| Workflow | Run | Result | Evidence |
|---|---:|---|---|
| Build WashDesk Installers | #1641 | **SUCCESS** | https://github.com/zaid404sec/zaid404sec/actions/runs/52722639613 |
| Local AI Package Validation | #285 | **SUCCESS** | https://github.com/zaid404sec/zaid404sec/actions/runs/52722639598 |
| Public Website Checks | #695 | **SUCCESS** | https://github.com/zaid404sec/zaid404sec/actions/runs/52722639620 |

Installer #1641 completed Android APK, Windows EXE, booking/Edge Function type-check and read-only booking smoke, and source/handover/full release packaging jobs. The previously failing obsolete local-AI architecture assertion is no longer failing on the tested application source.

Local AI validation #285 completed:
- Windows PowerShell syntax validation.
- Docker Compose syntax validation (without starting containers).
- Local-only network exposure and no unofficial WhatsApp stack checks.
- Disposable PostgreSQL CRM migration/RLS tests.
- Separate disposable PostgreSQL customer-payment migration/RPC tests covering FIFO allocation, partial/manual allocations, idempotent retry, overpayment rejection, reversal, child invoice payment rows and Owner-only RLS.

Website #695 passed its checks. It did not deploy or promote the production website.

## Section 18 defect status

### 1. Customer credit/outstanding collection

**Source + isolated test: PASS. Production activation: BLOCKED.**

- Existing client uses the atomic `washdesk_collect_customer_payment` and `washdesk_reverse_customer_payment` RPCs.
- Migration: `car-wash-erp/supabase/migrations/20261227000200_customer_level_outstanding_collections.sql`.
- Exact named arguments are covered by source regression.
- Disposable PostgreSQL test in Local AI run #285 applied the migration and passed Owner-only RLS, FIFO, partial collection, manual allocation, duplicate idempotency, overpayment rejection, reversal and child-row consistency.
- Live Supabase read-only inspection still returns NULL for `public.washdesk_customer_payment_transactions` and both RPC signatures. The migration is not in the production migration ledger.
- Do not apply to production until the migration's existing fail-closed gate is satisfied: verified Owner backup SHA-256, isolated staging validation SHA-256, successful restore rehearsal and explicit Owner approval reference.

### 2. Purchases edit/cancel/delete and stock correction

**Source + P1–P12 regression: PASS. Physical/cross-device acceptance: BLOCKED.**

- Purchase correction uses stock quantity/value compensation rather than a blanket “any later movement” rejection.
- Permanent deletion is restricted to unused/unposted entries with no downstream stock/payment dependencies.
- Supplier payment correction is reversal + linked replacement; original history remains.
- Regression `pac-purchase-correction-regression.mjs` passed all P1–P12 cases in the current source tree, including later movements, quantity/item/unit-cost changes, payment correction, rollback and cross-device snapshot path.
- Actual second Owner device synchronization and Android/Windows installation/UAT have not been performed.

### 3. AI Marketing & CRM

**Source + isolated PostgreSQL tests + Edge Function type-check: PASS. Production activation: BLOCKED.**

- Source includes additive CRM schema, workspace/Owner RLS, Realtime, lead-capture, agent-webhook, Owner-authenticated local-runner pairing/revocation, private runner gateway, Vercel connector, three exported inactive n8n workflows, native Windows Ollama endpoint and approval-gated draft queue.
- Local AI run #285 passed disposable PostgreSQL CRM migration/RLS checks and local-only package security checks.
- Installer run #1641 type-checked the CRM Edge Functions.
- Live Supabase read-only inspection still returns NULL for `marketing_leads`, `agent_activity_logs` and `pac_local_runner_pairs`; `lead-capture`, `agent-webhook` and `local-runner-pair` are not deployed.
- Do not apply the production migration or deploy these functions until the backup/restore/staging/Owner-approval gate is satisfied.

## Regression checks executed from the source archive

The following source regression scripts passed when run directly from the extracted complete source tree:
- `pac-functional-audit-regression.mjs` — 652 control inventory entries, 56 literal data-action mappings, navigation/submit protections and Bookings renderer checks.
- `pac-purchase-correction-regression.mjs` — purchase acceptance P1–P12.
- `pac-ai-marketing-regression.mjs` — CRM integration, Owner access, lead/agent functions, RLS, Realtime, workflows and secret isolation.
- `pac-customer-payment-regression.mjs` — FIFO/manual allocation, idempotency, reversal and void-safe reporting.
- `pac-crm-hardening-regression.mjs`.
- `pac-staff-attendance-messaging-regression.mjs`.
- `verify-original-ai-marketing-prompt.mjs` — preserved prompt hash matches the canonical SHA-256.

Full `npm run validate` passed in the Android CI job of installer run #1641. The local container did not complete `npm ci` within its available time; do not represent a full local validation run as passed.

## Verified candidate artifacts from installer run #1641

All binaries below are from the same successful workflow run and application source commit `35e7d964934a1797641c2eacdac81e7146905ae1`.

| Artifact | Size | SHA-256 | Notes |
|---|---:|---|---|
| APK `Prime-Auto-Care-2.22.20.apk` | 57,857,139 bytes | `2a15490f7e4552a3fb2acb8c42d665db1f6def073aababa017c45206240f8395` | Debug-signed; not verified as an update to production signer |
| Windows `Prime-Auto-Care-Setup-2.22.20-x64.exe` | 107,746,565 bytes | `f89a7ce2418eaf33e5f97e6a130b5a60d87057445796e4ad1a4cec8a03b9ed50` | x64 NSIS installer; unsigned |
| Local AI setup ZIP | 113,853 bytes | See separate current artifact manifest | Contains n8n/Ollama local setup, private gateway, inactive workflows, migration/function source and backup/restore scripts |
| Full release package ZIP | 139,959,096 bytes | `cf409bc081b992c68aac6f7f5eaef0e0cd6e2a55dabb1e1088c65f6d8740ec7f` | Includes APK, EXE, manifest, checksums and release handover |
| CI complete-handover artifact ZIP | 2,142,420 bytes | `3a521cc17b11f5b1126c765dabc648d8e78842914141b21212d03917977a3235` | CI artifact wrapper containing the complete handover archive |

A complete project-source ZIP was rebuilt from the verified source tree with repository-relative paths and all regression-test inputs, including root `docs/functional-audit`, `ai-marketing-automation`, build workflow and protected prompt references. Archive validation and the seven focused regression scripts above passed. Source ZIP SHA-256: `5bc51dcc4ab4359ffdf68df81efbd6af1919af86fc7d22a6d285398b917964ac`.

## Live production status — read-only checks only

Supabase project `jkjudmkqaebrgllemris`:
- `marketing_leads`: absent.
- `agent_activity_logs`: absent.
- `pac_local_runner_pairs`: absent.
- `washdesk_customer_payment_transactions`: absent.
- `washdesk_collect_customer_payment(...)`: absent.
- `washdesk_reverse_customer_payment(...)`: absent.
- Production migration ledger does not contain the customer-collection or AI CRM migrations.
- Production Edge Function list does not include `lead-capture`, `agent-webhook` or `local-runner-pair`.

No production SQL migration, Edge Function deployment, customer/payment write, message send, Vercel promotion or PR merge was performed.

## Remaining release blockers

1. Owner backup + isolated restore evidence + explicit migration approval are required before production DDL.
2. Production migration and Edge Function deployment remain pending after approval.
3. Android production signing keystore/certificate is not configured; candidate APK is debug-signed.
4. Windows publisher certificate is not configured; EXE is unsigned.
5. Firebase configuration/server credential and active device token are not available; closed-app push remains unverified.
6. Real Android/Windows installation, physical button tests, cross-device live sync and Owner UAT remain pending. The 652-control inventory is source evidence, not physical acceptance.
7. Docker Desktop/Ollama were not installed or run on the Owner PC; local setup is packaged but first-run hardware acceptance remains pending.
8. WhatsApp/Instagram provider credentials/permissions and real message delivery remain unconfigured; all exported n8n workflows remain inactive by default.

## Next exact action

Obtain the Owner-approved backup/restore/staging evidence and approval reference through the secure project process. Until then, keep production migrations/functions untouched. Continue safe source-level work and Owner UAT preparation on PR #129; do not call the product production-ready or 100% complete.

## Follow-on Owner customer collection / invoice balance slice — 30 December 2026

Implementation and current evidence are recorded in `AI_HANDOVER/PR129_CUSTOMER_COLLECTION_BALANCE_CHECKPOINT_2026-12-30.md` and `AI_HANDOVER/WORK_CHECKPOINTS.md`. Source SHA used by the successful current build is `6e1e2aa6306264ca550c257df22816d3995c8acc`.

- Customer search/list/profile now display aggregate total collections distinct from current outstanding. Collection preview shows FIFO/manual amount applied and remaining balance per invoice; the ₹500 due / ₹250 receipt example leaves ₹250 on the oldest bill.
- New Bill shows previous outstanding, its new invoice amount and own due, and the projected total customer debt. Previous debt does not affect the new invoice grand total or the new invoice's initial payment allocation. Saved invoice issue-time snapshots flow into HTML/PDF/TXT.
- Automated evidence: installer #1684 PASS, website #738 PASS, local AI/PostgreSQL #350 PASS. These are source/build/disposable DB checks, not live production payment acceptance or physical Owner UAT.
- Production read-only state: customer payment table + collect/reverse RPCs absent; CRM tables and lead/local-runner functions also absent. No production migration/function/write/deployment occurred.
- APK and EXE hashes and download details are in the customer collection checkpoint. APK is debug-signed; EXE unsigned. Preserve installed application and user data.
- Keep PR #129 Open/Draft/Unmerged; no release sign-off until verified Owner backup, isolated restore, security/approval, production synthetic collection test, signed packages and physical Owner UAT.
