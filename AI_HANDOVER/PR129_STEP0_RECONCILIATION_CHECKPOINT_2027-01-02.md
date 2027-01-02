# PR-129 STEP 0 — LIVE STATE RECONCILIATION
**Date:** 2 January 2027 · **Repository:** `zaid404sec/zaid404sec` · **PR:** #129 OPEN / DRAFT / UNMERGED
**Branch:** `work/pac-complete-implementation-20261227` · **Base:** `work/prime-auto-care-2.22.3-release`
**Verified live head before this docs commit:** `a7f08fc0ee1ecc2cf318afbef822b8cc3e309fa9` (40 characters)
**Last application source commit:** `5bc4701579209da8ace9d589682861ee8d6e00fa`
**App:** 2.22.20 · Android package `com.washdesk.carwash.v53`

## Repository reconciliation
The live branch was fetched before writing. Commit `a7f08fc0ee1ecc2cf318afbef822b8cc3e309fa9` is a direct child of `5bc4701…` and changes only `car-wash-erp/website/googledc93e5ae9fdb32b5.html`. Older status/checkpoint docs ended at UNIT-019 / UNIT-020 start. They are now reconciled from live commits and workflow results; no application source has been modified in Step 0.

## Unit status
- UNIT-020: in-context New Bill service creation, focused regression and validation are committed. See `PR129_UNIT_020_FINISH_CHECKPOINT_2027-01-02.md`. Source/CI PASS; physical and live Owner-cloud transaction acceptance NOT TESTED.
- UNIT-021: staff attendance WhatsApp draft queue, status tracking, regression, backup/sync integration and gated additive migration are committed. See `PR129_UNIT_021_FINISH_CHECKPOINT_2027-01-02.md`. Source/CI PASS; manual send/delivery and production sync NOT TESTED / NOT APPLIED.
- UNIT-022A: Staff Advance issue date/time/reference and validation committed with regression. See `PR129_UNIT_022A_FINISH_CHECKPOINT_2027-01-02.md`. Source/CI PASS; lifecycle reversal/register/month reconciliation remain UNIT-022B.
- Next unit: UNIT-022B — Staff Advance append-only reversal, register and monthly reconciliation.

## Evidence
- Installer [#53190456470](https://github.com/zaid404sec/zaid404sec/actions/runs/53190456470) SUCCESS on source `5bc4701…`: Android validation/APK, Windows x64 installer, Google Reviews/Booking Edge Function type-check, and source/handover/full-release packaging passed.
- Public website [#53190456492](https://github.com/zaid404sec/zaid404sec/actions/runs/53190456492) SUCCESS; Local AI/PostgreSQL [#53190456473](https://github.com/zaid404sec/zaid404sec/actions/runs/53190456473) SUCCESS on `5bc4701…`.
- Exact branch-head Local AI/PostgreSQL push run [#53246449216](https://github.com/zaid404sec/zaid404sec/actions/runs/53246449216) SUCCESS on `a7f08fc0ee1ecc2cf318afbef822b8cc3e309fa9`.
- The current head adds only the Search Console file. No full Android/Windows installer run was found on this exact head; latest installer evidence is for `5bc4701…`.

## Functional control inventory
`docs/functional-audit/button-inventory.csv` has **769 data rows, all 769 IDs unique**.
- Android: 769 NOT TESTED.
- Windows: 764 NOT TESTED + 5 N/A (Android-only dock).
- Overall status: 769 NOT TESTED. Physical acceptance: **0**.

## Search Console, Reviews and Vercel
- Exact file path: `car-wash-erp/website/googledc93e5ae9fdb32b5.html`; fetched body matches the 53-byte exact Owner string `google-site-verification: googledc93e5ae9fdb32b5.html`. Expected SHA-256: `d59ca90ef87928bd91ec5e8cada2bc23c862e60cb1b62d8aa79fd6fe9ab2398f`.
- Public root URL remains NOT VERIFIED. A previous HTTP 404 is reported in the Owner brief; current tools did not establish a successful unauthenticated HTTP 200 with byte-exact content.
- Vercel project `prime-auto-care` (`prj_TDEAylEd55OPJKN7oXgI7IoEFNAP`) includes `prime-auto-care-sigma.vercel.app`. Preview attempt for `a7f08fc0ee1ecc2cf318afbef822b8cc3e309fa9` failed with `git_info_fail`, deployment `dpl_45MRafRgtQfv2nY45knMk7YCJ9m7`.
- Existing production deployment remains `dpl_8t4tvEpqskuDZPraPAjg7aGLf3A8`, source `d3de566a568340fb58600e4a92dfc635e0efaefa` on `work/pac-uiux-full-redesign-20261219`. Retained as rollback candidate; no alias changed. Vercel root/build settings remain to be inspected before UNIT-026.
- Google Reviews is a separate integration. The live page states that review sync waits on Google API access; real credentials/review feed are not verified. Do not fabricate reviews or treat Search Console HTML as Google Reviews authorization.

## Release gates
- Version 2.22.20, package `com.washdesk.carwash.v53`.
- Installer run #53190456470 uploaded debug/development APK, unsigned Windows installer, source ZIP, handover ZIP, local-AI setup and full release package. Inner APK/EXE hashes have not been extracted/recomputed in this checkpoint; do not reuse older UNIT-019 hashes.
- Physical install/upgrade/data retention, all control interactions, Owner UAT, original Android signing key, Windows Authenticode, backup/restore rehearsal, production migration/security approval, FCM closed-app delivery, real booking writes, manual WhatsApp sends and PDF sample comparison remain pending.
- No production database write, migration, Edge Function deployment, website production deployment/promotion, external message, PR merge or history rewrite occurred.

## Next
Start UNIT-022B from this remote checkpoint. Inspect every consumer of Staff Advance adjustments in recovery, payroll, daily/monthly register, PDF/Excel and sync/backup. Add append-only reversal/correction events, deterministic date/month balance logic and isolated regression fixtures. Do not mutate live production records.
