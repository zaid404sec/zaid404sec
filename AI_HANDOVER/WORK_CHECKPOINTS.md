# Work checkpoints — Prime Auto Care / WashDesk PR #129

> Resume record for the existing implementation. Update after every independently tested and pushed slice. A documentation checkpoint is not evidence of feature completion.

## Current baseline (refreshed 30 December 2026, Asia/Kolkata)

- Repository: `zaid404sec/zaid404sec`
- PR: [#129](https://github.com/zaid404sec/zaid404sec/pull/129) — Open / Draft / Unmerged
- Branch: `work/pac-complete-implementation-20261227`
- Base branch: `work/prime-auto-care-2.22.3-release`
- Baseline HEAD before this checkpoint: `941b506b49e6a38f5e0bf0cb945f33b055aa5d15`
- App version: `2.22.20`
- Android package (last verified installer manifest): `com.washdesk.carwash.v53`
- Production Supabase project: `jkjudmkqaebrgllemris`
- Latest baseline CI:
  - Website Checks #708 — PASS: https://github.com/zaid404sec/zaid404sec/actions/runs/52756213448
  - Local AI Package Validation #302 — PASS: https://github.com/zaid404sec/zaid404sec/actions/runs/52756213533
  - Installer #1654 — FAIL: https://github.com/zaid404sec/zaid404sec/actions/runs/52756213417
- Installer #1654 failure is in `npm run validate`: `ReferenceError: roundStockQuantity is not defined` while `validate-app.mjs` evaluates `buildDateWiseBusinessReport()`. Android and Windows package jobs did not complete successfully at this baseline.
- Current production read-only check (same refresh): `washdesk_customer_payment_transactions`, `washdesk_collect_customer_payment(...)`, `washdesk_reverse_customer_payment(...)`, `marketing_leads`, `agent_activity_logs`, and `pac_local_runner_pairs` all returned NULL. No production SQL/function write was performed.

## Controlling release constraints

- Sections 20, 21 and 22 of `Prime-Auto-Care-PR129-Continuation-Pack-P0-Repair-Update.zip` control this work.
- Free-first architecture: production Supabase remains the only canonical business/CRM database; local PostgreSQL is for AI worker execution state only; GitHub Actions uses disposable PostgreSQL 17 tests.
- Do not create a paid Supabase branch, restore inactive NOVA, create Neon/VPS or any billable service.
- No production migrations, function deployment or business-data writes until a verified Owner cloud backup, isolated restore rehearsal, migration/RLS security review and explicit Owner approval are all evidenced.
- Do not expose service-role/signing/provider secrets or ask the Owner to install Docker/Ollama before local setup package tests pass.
- Do not tell the Owner to uninstall the live APK or clear app data. Verify signing compatibility first.

## Checkpoint log

### Baseline recovery / interrupted-session reconciliation
- Date: 2026-12-30
- Starting HEAD: `941b506b49e6a38f5e0bf0cb945f33b055aa5d15`
- Result: BASELINE RECOVERED; no feature declared complete by this entry.
- Prior branch commits reviewed:
  - `819b418de6146eebc1bb729175fb7f923a7ceb60` — free-first architecture documentation.
  - `c61865acc875f7fb4a77196cdcdc6f1ecc402742` — invoice payment fail-closed UI / stock precision changes.
  - `a275f7691644a9c65881d31e1bf0b22ca5a18f3d` — synthetic ₹200 payment test scenario.
  - `887d24b94d2de5fe78c7edd6d606c948449485d7` — customer-payment source assertions.
  - `941b506b49e6a38f5e0bf0cb945f33b055aa5d15` — injected stock rounding helper into the financial-action test scope.
- Last installer failure still remains: rounding helper is missing from a separate test VM context in `scripts/validate-app.mjs`. Fix the harness only if the test is meant to execute source helpers; do not remove or weaken the production stock helper.
- Production effect: none. Migration/deployment effect: none. Owner approvals: not asserted/assumed.

## Next checkpoints (incomplete)

| ID | Scope | Status | Required evidence |
|---|---|---|---|
| A | Reproduce Bill payment failure and trace UI → RPC → DB → RLS → response | INCOMPLETE | Exact current APK/source path, live object/signature check, isolated failure and corrected path |
| B | Payment backend/RPC, ₹200 partial/full/reversal/idempotency tests | BLOCKED for production; source/isolated work pending | PostgreSQL 17 synthetic tests; production gate not bypassed |
| C | Bill UI, invoice allocation, customer outstanding and history | INCOMPLETE | Source tests plus canonical isolated transaction tests |
| D | Purchases Edit/Cancel/payment/history/Legacy verify and stock precision | INCOMPLETE | Focused purchase tests incl. same-unit, conversion, product switch, later movement, linked supplier payment |
| E | CRM schema/RLS/Realtime/lead capture/PC pairing diagnostics | BLOCKED for production; local free-first packaging incomplete | Synthetic DB/function tests; real state reports disabled until functions deployed |
| F | Full action/button inventory and regression coverage | INCOMPLETE | Source-controlled inventory and automated dispatch/permission tests |
| G | Full application validation, APK/EXE, website/booking current-head checks | INCOMPLETE | All current-head jobs pass, signing state and exact artifact hashes |
| H | Source, AI setup and complete handover packages | INCOMPLETE | Packages from same verified release SHA with checksums |

## Release sign-off (not complete)

- Release SHA: pending
- Android APK: pending; baseline debug/unsigned status must not be treated as install-compatible
- Windows EXE: pending; verify Authenticode signing
- Source ZIP / handover ZIP / AI setup package: pending
- Physical Android/Windows Owner UAT: pending
- Second Owner-device sync: pending
- Production migration/deployment: not approved / not performed
- Provider delivery (WhatsApp/Instagram): not enabled / not verified
