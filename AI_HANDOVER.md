# PRIME AUTO CARE / WASHDESK — AI HANDOVER ENTRY POINT

**Latest verified production baseline:** WashDesk 2.20.13, Android package `com.washdesk.carwash.v52` (last production baseline recorded in `AI_HANDOVER/PROJECT_STATE.md`).

**Current update candidate:** 2.21.0 on branch `update/prime-auto-care-premium-3d-release`. This is a source candidate only until the matching GitHub Actions run, Vercel preview, package signing and real-device acceptance are verified. It has not been merged into `main` and must not be described as deployed production.

## Read these first
1. [2.21.0 AI handover](car-wash-erp/docs/AI-HANDOVER-2.21.0.md) — current architecture, requirements, business rules, safety constraints and next steps.
2. [2.21.0 release status](car-wash-erp/docs/Prime-Auto-Care-2.21.0-RELEASE-STATUS.md) — implemented changes and release gates.
3. [Owner acceptance checklist](car-wash-erp/docs/Prime-Auto-Care-2.21.0-OWNER-TEST-CHECKLIST.md).
4. [Production project state / historical evidence](AI_HANDOVER/PROJECT_STATE.md).
5. [Setup notes](car-wash-erp/docs/Prime-Auto-Care-2.21.0-SETUP-AND-STATUS.txt).

## Repository and environment
- Repository: https://github.com/zaid404sec/zaid404sec
- App root: `car-wash-erp/`
- Existing Vercel production site: https://prime-auto-care-sigma.vercel.app/
- Existing customer booking page: https://prime-auto-care-sigma.vercel.app/booking/
- Existing Supabase project: `jkjudmkqaebrgllemris` — production data; preserve it.

## Non-negotiable rules
- Continue the existing project; do not rebuild from scratch.
- No destructive database reset, no replacement Owner account, no new workspace, no erasing local/offline records.
- Never include credentials, keystores, signing passwords, private keys or access tokens in Git, archives, logs or chat.
- Android updates over the existing package require an exact signing-certificate match. Debug builds are not automatically compatible.
- The 4 paid + 1 free reward must be for the same customer and same normalized vehicle registration; taxi/commercial/fleet are excluded. No unapproved service price may be invented.
- The 2.21.0 loyalty UI calculation is not yet protected by an atomic server-side ledger; multi-device concurrent redemptions remain a release gate.
- Do not alter production Vercel aliases or the live Supabase schema until preview, CI and acceptance checks pass.

Continue from the latest branch commit, inspect the actual files, run tests and update this handover after every verified release. Never report source-only work as a completed deployment.
