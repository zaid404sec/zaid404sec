# PRIME AUTO CARE / WashDesk — UNIT-014 FINISH CHECKPOINT
Date: 1 January 2027  
Repository: \`zaid404sec/zaid404sec\`  
PR: [#129](https://github.com/zaid404sec/zaid404sec/pull/129)  
Branch: \`work/pac-complete-implementation-20261227\`  
App version: \`2.22.20\`  
Android package: \`com.washdesk.carwash.v53\`

## 1. Authoritative Git state

- Tested application source SHA: \`3ee2d092a3838089f1086f79f7afe13b3db2f60e\`.
- Pre-unit rollback point: \`0bb82f94b362cac3149f5521d1d9ea1afab64ef8\`.
- Implementation sequence:
  - \`1944623073677f4e96f48931907d9159d87ef973\` — implement UNIT-014 embedded purchase model and safeguards.
  - \`042dce89cc9317ce4acd890e0314c48d5aa20031\` — fix self-contained regression guards and merge tombstone tie.
  - \`f07d7bb836f26226eb20b22a16ea8c5e6d05b877\` — add legacy report fixture adapters.
  - \`3ee2d092a3838089f1086f79f7afe13b3db2f60e\` — complete version-2 predicate in report fixture.
- Branch updates were fast-forward compare-and-swap only (\`force:false\`); no reset or force-push.

## 2. Implemented in UNIT-014

- Added \`car-wash-erp/src/purchase-model.mjs\` with \`buildPurchaseV2Parent\`, \`readPurchaseLines\`, \`purchaseItemsSummary\`, paise conversion helpers, canonical serialization and whole-parent merge helpers.
- V2 parent stores embedded \`lines[]\`; each line contains stable ID, item ID/name snapshot, quantity, unit, explicit conversion factor, base quantity, unit cost in paise, line total and deterministic stock movement ID.
- Supplier payment history remains on the parent purchase. Total payments are bounded by the parent total.
- Legacy flat purchase records remain readable through a synthetic single-line adapter; reads do not rewrite historical records.
- Existing list/report exports show v2 item summaries and parent totals.
- Version-2 edit/cancel/delete/payment/correction/reversal paths remain blocked with explicit messaging until line-aware behaviour is implemented.
- Added a six-line ₹2,320 model fixture, conversion/rounding/invalid-input/duplicate-ID/legacy compatibility/sync/tombstone tests and nested-backup assertions.
- No separate purchase-lines table and no production SQL migration were introduced.

## 3. Exact-head CI and build evidence

All three workflows succeeded against source SHA \`3ee2d092a3838089f1086f79f7afe13b3db2f60e\`:

| Workflow | Run | Result |
|---|---:|---|
| Build WashDesk Installers (Android, Windows, Edge type-check, source/handover package) | [#53144807968](https://github.com/zaid404sec/zaid404sec/actions/runs/53144807968) | PASS |
| Public 3D website and booking smoke test | [#53144807942](https://github.com/zaid404sec/zaid404sec/actions/runs/53144807942) | PASS |
| Local AI / CRM / disposable PostgreSQL validation | [#53144808023](https://github.com/zaid404sec/zaid404sec/actions/runs/53144808023) | PASS |

### Android APK

- Artifact ID: \`18403981062\`; artifact archive digest: \`sha256:ca602ef25a7525a86ce29930e6471d00fe21eb80f07b51bf93f0e43e11fd8050\`.
- Extracted binary: \`Prime-Auto-Care-2.22.20-debug.apk\`.
- Size: 57,867,571 bytes.
- Package string independently observed in APK: \`com.washdesk.carwash.v53\`.
- Android CI compiled APK package/version/WhatsApp-plugin verification step passed.
- Binary SHA-256: \`fd7c5eaf99e8a6be8cb06d2c5abadc3c35c8c235bfef3718578bd410e0874352\`.
- Debug build; production keystore/update compatibility is not verified.

### Windows x64 EXE

- Complete artifact ID: \`18403708456\`; archive digest: \`sha256:adff0eeac7e86e316484f8093272d24da7b3a42fa27c095568f88aa3320b78e7\`.
- Extracted binary: \`Prime-Auto-Care-Setup-2.22.20-x64.exe\`.
- Size: 107,751,873 bytes.
- File inspection identifies a PE32 GUI executable / Nullsoft NSIS installer.
- Authenticode security directory is empty; installer is unsigned.
- Binary SHA-256: \`6f63e7ed01d0b2a7fddb743c6419bf3f1e56abc2714de30220f94cf864b0f65a\`.
- Reassembled from split artifacts 1 (\`18404255482\`) and 2 (\`18404150767\`); byte-for-byte comparison with complete EXE passed and SHA-256 matched.

### Additional uploaded CI artifacts

- Full release package: \`18404380729\` (139,849,774 bytes).
- Local AI setup: \`18403767880\`.
- Source archive: \`18403713225\`.
- Complete project handover: \`18403618635\`.

## 4. Rollback / resume

- Keep all existing commits and this checkpoint. Do not reset, rebase shared history or force-push.
- To undo UNIT-014 source changes in a future emergency, use a new forward revert commit in this order:
  \`git revert --no-edit 3ee2d092a3838089f1086f79f7afe13b3db2f60e f07d7bb836f26226eb20b22a16ea8c5e6d05b877 042dce89cc9317ce4acd890e0314c48d5aa20031 1944623073677f4e96f48931907d9159d87ef973\`
- The pre-unit base \`0bb82f94b362cac3149f5521d1d9ea1afab64ef8\` remains in history.
- Resume by re-fetching PR #129 and its latest head; continue with UNIT-015 only after confirming the live head has not moved.

## 5. Next work and still-open acceptance

**Next unit: UNIT-015 — multi-line purchase creation UI and atomic line-wise stock posting.** It must generate one parent voucher, stable line/movement IDs, validated totals and a complete retry/idempotency path. Do not expose the UI until source tests cover stock ledger, reports, backups and cloud merge.

UNIT-014 does not complete the entire five-part mandate. Physical Android/Windows installation and interactions, all 697 controls, cross-device booking persistence, background/locked notifications, financial reconciliation and Owner UAT remain NOT TESTED / PENDING. The APK is a debug test candidate and the EXE is unsigned; neither is a production release. PR #129 remains Draft and unmerged. No production data, schema, migration, deployment, website promotion or account data was changed by this work.
