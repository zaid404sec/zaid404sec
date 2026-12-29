# P0 Application-Wide Functional Audit — 29 December 2026

**Project ID:** PAC-PR129-20261229 · **Batch:** BATCH-001  
**Repository:** zaid404sec/zaid404sec · **PR:** #129 Open / Draft / Unmerged  
**Branch:** work/pac-complete-implementation-20261227 · **Starting PR head:** df51dc6e126a99066fde635c264a473a216941a8 · **App version:** 2.22.20

## P0 status: OPEN — reported failure not yet repaired

The owner reports approximately 98% of APK buttons not working. This is an owner-reported estimate, not a measured failure rate. Inventory entries start NOT TESTED until actual actions are executed.

- Installer workflow #52559142867 passed on the exact starting PR head; Android APK, Windows installer and package jobs passed.
- Public website checks #52559142871 passed; no production deployment/promotion was performed.
- The source inventory covers 284 button declarations across the main app, CRM and Android dock, plus form/link/input/select/textarea declarations.
- Source shows setPage() → render(), a central document-level click dispatcher, separate CRM event delegation and an Android dock bridge to window.PACSetPage.
- Existing navigation regression checks source strings and mocked rendering; it does not execute actual clicks, writes, async actions or physical device interactions.
- A common runtime root cause has not been proven. Root-cause investigation remains OPEN; no cosmetic/speculative patch is claimed.

**Next exact task:** add DOM-level tests around the actual navigation and click dispatcher, reproduce the Booking-highlight / Business-Overview mismatch, isolate the proven root cause, then repair it.

---

# CURRENT PART 1 CHECKPOINT — PRIME AUTO CARE / WASHDESK

**Updated:** 28 December 2026 (Asia/Kolkata)  
**PR:** https://github.com/zaid404sec/zaid404sec/pull/129 (Open / Draft / Unmerged)  
**Branch:** `work/pac-complete-implementation-20261227`  
**Latest corrective source SHA:** `53d9d30ccd2164375f98b647eb0eef651150eeb8`  
**Candidate:** 2.22.12 · Android versionCode 22212 · package `com.washdesk.carwash.v53`  
**Build:** [workflow #52325700291](https://github.com/zaid404sec/zaid404sec/actions/runs/52325700291) queued; last full successful build #52317646856 was on predecessor head 1637a264a00b3aa02ae5feac51cbf866bf0bab02.

## Result: SOURCE CORRECTIVE BATCH CHECKPOINTED / ACCEPTANCE PARTIAL

- Part 1 PAC: 176 assigned; 4 retained YES / 172 NO.
- Part 1 LEG-360: 106 mapped; 2 retained YES / 104 NO.
- Owner-365 separate inventory: 4 YES / 361 NO; Part 1 mapped portion 120 rows, 2 retained YES / 118 NO.
- Corrective source: forward/rollback map parity is regression-tested for all 25 stable IDs; exact en-dash mismatch in Floor Mat Supply rollback fixed; client + server duplicate-mobile guard is regression-tested.
- No requirement status was promoted by source-only tests or CI.

## Remaining NO acceptance classes

Dashboard financial reconciliation and cross-device parity; service catalogue backup/restore and migration apply/rollback in restored isolated staging; invoice/payment split/later/concurrency/reversal/overpayment acceptance; customer role/RLS/persistence and cross-device acceptance; missing original outstanding statement; PDF ledger/render/actual-file share tests. Owner UAT remains pending and has not been requested or performed.

## Production boundary

No Supabase staging or production migration/write, no Vercel production promotion, no outbound customer message, no physical device test, no Owner UAT and no PR merge. Staging project `yhoontzxjndajxxyljxa` remains INACTIVE. The Part 5 prompt files remain byte-identical.

---

# PRIME AUTO CARE — IMPLEMENTATION STATUS

**Updated:** 28 December 2026 (Asia/Kolkata)  
**Repository:** [zaid404sec/zaid404sec](https://github.com/zaid404sec/zaid404sec)  
**PR:** [#129 — Draft / Open / Unmerged](https://github.com/zaid404sec/zaid404sec/pull/129)  
**Branch:** `work/pac-complete-implementation-20261227`  
**Latest PR head at this update:** `5f96ca0cb843b52383a6811bd8939b4f6c42cde5`  
**Latest application/test-code fix commit:** `b52f82a8acbc00deb9edb51515a75eee4bd1debb`  
**App version:** `2.22.8`  
**Android package:** `com.washdesk.carwash.v53`  
**Release decision:** **NOT READY — candidate source only; latest Android/Windows run not yet complete.**

## Latest source-only CRM hardening update

**PR head before this documentation refresh:** `b18d3d3587b17a217567a240497f780b105437be`  
**Latest source areas changed since the previous status snapshot:**
- Dedicated `pac-crm-hardening-regression.mjs` created and wired into `npm run validate`; the original AI marketing regression suite was restored from its clean application-source baseline to eliminate duplicate declarations.
- Public lead capture now allows only the verified production site origin, requires Turnstile, prunes expired per-isolate rate-limit buckets and caps that map at 5,000 entries.
- Inbound WhatsApp never establishes opt-in. Exact STOP/UNSUBSCRIBE/REMOVE ME/OPT OUT commands are recorded as opt-out; the flow exits without an automated reply. Both timed workflows fetch current consent immediately before the send node, with an explicit no-send branch if consent was revoked during the wait. All n8n workflows remain inactive.
- A secure Owner CRM opt-out RPC sets `whatsapp_opt_in=false`, stamps `whatsapp_opt_out_at`, clears `next_followup_at` and appends `WHATSAPP_OPT_OUT` activity. The UI exposes a manual Owner opt-out control.
- A secure Owner lead-status RPC updates `Booked` / `Review_Requested` and appends `LEAD_BOOKED` / `REVIEW_REQUESTED` activity atomically. The UI confirms these actions. Request Review records state only; it does not send a message.
- The versioned AI CRM migration and the standalone schema now include these Owner RPCs. Forward/rollback service migrations and the customer-collection and AI CRM migrations retain pre-DDL backup/restore/staging/Owner-approval gates.
- **These CRM source changes are not production-deployed.** The AI CRM migrations remain unapplied; no outbound message, FCM event or real customer campaign has been sent.
- The first automated run after these test changes exposed duplicated regression declarations. The AI test suite was restored from its clean baseline and the new test suite separated. A fresh installer CI result on the resulting PR head is required before any candidate binary is treated as current.

## 1. Exact audit totals

The supplied 555-row work order has 555 unique continuous PAC IDs, PAC-001 through PAC-555.

| Scope | YES | NO | Total | Complete |
|---|---:|---:|---:|---:|
| New PAC implementation audit | 66 | 489 | 555 | 11.9% |
| Existing Legacy-365 Owner acceptance list | 4 | 361 | 365 | 1.1% |

The 365 checklist rows use the older identifiers PAC-001..PAC-365. The new work order uses PAC-001..PAC-555. They are different lists; the `Legacy-365` prefix is used in the crosswalk. Do not add the two totals.

Files:
- [555-item PAC implementation audit](AI_HANDOVER/PAC_IMPLEMENTATION_AUDIT_2026-12-28.md)
- [Legacy-365 crosswalk to new PAC IDs](AI_HANDOVER/PAC_365_CROSSWALK_2026-12-28.md)
- [Legacy 360 checklist and first ERP PDF blocker](AI_HANDOVER/LEGACY_360_CROSSWALK_BLOCKER.md)
- [365-item Owner acceptance checklist](car-wash-erp/docs/Prime-Auto-Care-2.22.8-365-ITEM-OWNER-ACCEPTANCE-CHECKLIST.md)
- [Owner UAT plan — for later, not a test request](AI_HANDOVER/OWNER_UAT_PLAN_2026-12-28.md)

The exact original 360-item “Complete Final Release Verification & Tracking Checklist” and original first ERP-requirements PDF were not found in the accessible Library/current conversation or inspected repository searches. PAC-018 remains NO. The 360-row crosswalk is blocked until the exact original checklist is supplied; no mapping was invented.

## 2. Current repository and PR state

- PR #129 remains on the existing canonical repository and branch; no restart, replacement repository, force-push or destructive ref change.
- The existing architecture remains HTML/CSS/modular JavaScript, Capacitor Android, Electron Windows and Supabase. There is no React/TSX app rewrite.
- New implementation and evidence commits remain on the same PR branch. No production customer/invoice/payment/booking/staff/inventory rows were edited.
- The source-code baseline before the latest fixes was `3f2843abdfbc6168e2c1fe4a0bfde674ad25fc52`. New code commits in this continuation:
  - `8823e6977c85500da51e5e07b55c26e156c5d523` — customer collection migration fail-closed backup/restore/staging/Owner-approval gate.
  - `e786132028bc6d5e11891f58eaa71e930c4ca256` — regression assertions for the migration release gate.
  - `1a0fdf6f8e24f2e8e92d3ba7718b2b0bf165d814` — new 5+1 loyalty accrual, Owner wording, invoice rule snapshot and historical wording compatibility.
  - `5cd5f3745537696142aff66e0d924ee1beeded45` — app validator checks 5+1 settings.
  - `8ff1d89da22ff0b25358e606388e638b035a2f74` — release regression assertions for the new 5+1 threshold.
  - `43c518194363d247fd61b05a0a2814bb3d380641` — moved the loyalty rule snapshot assertion after app-source initialization.
  - `b52f82a8acbc00deb9edb51515a75eee4bd1debb` — removed the stale 4+1 accrual assertion.
- Latest documentation records now include the 555 audit, 365 crosswalk, source blockers, and later Owner UAT plan.

## 3. Implementation changes made

### Loyalty
- New private-customer reward rule is five fully paid eligible washes plus one free wash.
- New invoice records include `loyaltyRequiredPaidWashes: 5`.
- Invoice/PDF wording reads the saved invoice rule snapshot. Older records without that field retain the historic four-wash explanation; new records use five.
- Existing taxi/commercial exclusions remain.
- Latest Android CI previously caught stale assertions in the regression harness. Those assertions have been corrected; new current-head CI must pass before this change is considered build-verified.

### Customer-level outstanding collections
- The existing migration remains additive and uses the current `washdesk_sync` canonical snapshot. Each allocation is appended to the existing invoice-payment array and grouped by a collection ID; the new header table is not a separate editable balance source.
- The migration now stops before any DDL unless the same execution session contains a 64-character Owner backup SHA, a 64-character isolated staging-evidence SHA, successful restore flag and an Owner approval reference.
- This gate is a safety precondition, not evidence that a backup or restore has actually happened.
- The migration has not been applied to production.

## 4. Latest automated checks

- [Public website / booking run 52224303879](https://github.com/zaid404sec/zaid404sec/actions/runs/52224303879) passed on tested checkpoint `57f33df49983e98492491e2696106168568b75d3`. It runs 3D website regression and read-only live booking configuration/availability smoke.
- [Installer / Android / Windows / backend run 52224303941](https://github.com/zaid404sec/zaid404sec/actions/runs/52224303941) was still running at the time of this status update. Backend type checks and read-only booking smoke passed; Android APK and Windows EXE jobs had not completed. No artifacts from this run are considered final yet.
- Two earlier Android CI attempts failed in the regression script due to obsolete/misplaced loyalty assertions; the app validator and other source suites had passed. The assertions were fixed in `43c5181` and `b52f82a`; the current run is the proof gate.
- Local `npm ci` in this environment hit an npm registry DNS `EAI_AGAIN` error. A local source validation attempt used the checked-out repository snapshot and a temporary esbuild transpile shim; this is supporting evidence only, not a replacement for the official GitHub CI install/build.
- No new binary artifact from a passing current-head Android/Windows workflow is yet reported here.

## 5. Live production Vercel status

- Project serving `https://prime-auto-care-sigma.vercel.app/`: Vercel project `prime-auto-care`.
- Production deployment still points to `work/pac-uiux-full-redesign-20261219`, commit `d3de566a568340fb58600e4a92dfc635e0efaefa`.
- A ready preview inspected in this audit also points to the older branch `work/pac-uiux-full-redesign-20261219`, commit `d754940f5d4c609b6e131c671ffe2e2566b32576`.
- Vercel Git deployment context reported no linked projects/origin connections for the account; no deployment from PR #129 was found.
- Existing public URLs remain:
  - Main: https://prime-auto-care-sigma.vercel.app/
  - Booking: https://prime-auto-care-sigma.vercel.app/booking/
- No production alias promotion or PR preview deployment was performed. Production main/booking therefore still do not serve the current PR #129 source.

## 6. Live production Supabase status

Project: `jkjudmkqaebrgllemris` (Prime Auto Care, Postgres 17.11, ACTIVE_HEALTHY).

Read-only evidence:
- 37 public tables listed.
- `public.washdesk_invoice_idempotency` exists.
- `public.washdesk_customer_payment_transactions`, `public.marketing_leads` and `public.agent_activity_logs` are absent.
- Latest migration version is `20261219124654 pac_atomic_invoice_commit_prod_20261219`.
- `lead-capture` and `agent-webhook` functions are not deployed in production.
- Existing active booking, reviews, communication and backup functions remain.
- A separate staging project `yhoontzxjndajxxyljxa` is paused/inactive.

No production table/schema/data/RLS/Edge Function writes were performed. The service, outstanding-collection and AI CRM changes remain migration-source work only.

Security advisor observations to review in staging: 24 RLS-enabled tables with no policies (INFO), 11 authenticated-executable SECURITY DEFINER findings (WARN), anonymous sign-in setting (WARN), and leaked-password protection (WARN). Performance advisor reports 32 unindexed foreign keys and 14 unused indexes (INFO). These counts are not proof of exploitability; review each object and preserve current role functionality before any change.

## 7. Release and integration blockers

1. Original 360-item checklist and first ERP requirements PDF not located — owner must upload exact originals for historical reconciliation.
2. Owner invoice PDF and outstanding statement PDF samples missing — exact template match cannot be accepted.
3. Original Android production signing keystore and installed-app certificate match not available — debug APK cannot be treated as an in-place upgrade.
4. Windows publisher signing certificate not configured — Windows installer is unsigned.
5. Owner Cloud Backup, SHA-256 and isolated restore rehearsal not recorded — customer collection/service/CRM migrations are blocked.
6. CRM migration security-model approval and active isolated staging are outstanding; production CRM tables/functions absent.
7. Firebase Android config and Firebase server service-account credential not configured — closed-app FCM not active/verified.
8. Turnstile keys, n8n, Evolution API, Meta/Instagram credentials, consent and provider callbacks not configured — outbound automation remains inactive.
9. PR #129 Vercel preview not deployed; desktop/mobile visual verification remains.
10. Physical Android and Windows installation, multi-device and full customer-to-invoice-to-payment acceptance remain unperformed.

## 8. Safe next execution order

1. Complete run 52224303941; diagnose and fix any remaining Android/Windows validation/build failures. Download artifacts only when all jobs pass.
2. Fix release packaging: remove the stale 2.22.3 docs and stale Vercel preview links; include the current audit, 365 checklist, 365 crosswalk, legacy source blocker, status and UAT plan; generate a per-artifact release manifest that records PR number/head/base SHAs, workflow run, package IDs, file sizes and SHA-256.
3. Re-run latest-head CI after workflow edits and verify APK/EXE/source/handover/full ZIPs from one run.
4. Continue safe source-level improvements on invoice, collections, catalogue, bookings, staff, inventory, purchase, expenses, reports and platform parity. Keep end-to-end financial tests in isolated staging.
5. Resolve exact original source and PDF samples with the owner only when needed; keep dependent items NO.
6. Resolve Vercel project linkage and create an isolated preview from PR #129; do not promote production.
7. Complete backup/restore, secure staging migration and Owner approval gates before any production database change.
8. Request physical Owner UAT only after the implementation and current-head artifacts have passed and the separate UAT entry conditions are met.

**Current release state:** PR #129 remains Draft/Open. APK installation approved: NO. EXE installation approved: NO. Main/Booking production deployment approved: NO. Production database migration approved: NO.
