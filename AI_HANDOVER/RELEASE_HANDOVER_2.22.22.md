# PRIME AUTO CARE / WASHDESK — RELEASE HANDOVER 2.22.22
Date: 2 January 2027
Status: Development candidate / Owner acceptance pending — NOT production approved.

## Source and CI
- Repository: zaid404sec/zaid404sec
- PR #129: open / Draft / unmerged
- Branch: work/pac-complete-implementation-20261227
- PR head: ab2252fcca53974acdb0e2e650ee1b61b0e01f54
- Base: work/prime-auto-care-2.22.3-release
- Version: 2.22.22
- Android application ID/version code: com.washdesk.carwash.v53 / 22222
- Installer workflow #1853 / 53287392545: success
- Disposable PostgreSQL and local AI validation #580 / 53287392552: success
- Website/booking smoke #907 / 53287392587: success

## SHA-256 for the actual files
| File | SHA-256 |
|---|---|
| Prime-Auto-Care-2.22.22-Business.apk | b58de3055c0edeb4cc0a13001dd8a591d3af97cbea726e7633fa9850dd616f59 |
| Prime-Auto-Care-Setup-2.22.22-x64.exe | 2c368c59fe3ef913bc25fa730b03f3293a98b8ab222d28785988eeada8cd0dfe |
| WashDesk-Prime-Auto-Care-2.22.22-Project-Source.zip | 5cb3e82a579a33fbecbd4d18d1fb92cf2d8032cea3809e55ef7f40c0c9e3d1da |
| WashDesk-Prime-Auto-Care-2.22.22-Full-Release-Package.zip | e7ee9552aa3fe42a68c87c19dedccd1fe927e32a164474dcbc6dcc29e866c84c |

Downloaded binary hashes were recomputed and match release manifest / SHA256SUMS.

## Build and installation warnings
- Android APK is DEBUG signed because the original production keystore is not configured. Do not install over the existing app or uninstall/clear current app data until certificate matching and data continuity are verified.
- Windows x64 NSIS installer is unsigned; no Authenticode publisher certificate is configured.
- Firebase config is absent; foreground/local alerts do not establish background/closed-app push delivery.
- Workflow packaging does not deploy Vercel, apply production migrations or send customer messages.

## Implemented source / CI evidence
- Multi-line purchase model and regression guards; Owner-online mutation guards and required package bundles.
- Existing-invoice later partial-payment and customer collection paths; FIFO/manual allocation, retry idempotency, reversal and Owner-only RLS tests passed in disposable PostgreSQL.
- Per-payment print/save receipt added to invoice payment history; source fixture tests full amount, allocation rows, balances and reversed receipt rejection.
- Staff attendance draft queue safeguards; advance recovery/reversal; payroll/day/month report and export regressions.
- Dashboard date-aware totals and record-backed drill-down source regressions.
- Public 3D website and customer booking source/link/read-only smoke tests.
- Complete automated source validation and Edge Function type-check passed.

## What remains
- Physical Owner acceptance of Purchase CRUD/stock, later invoice payments, receipt print/save, attendance selections/handoff, all controls, report drill-downs and PDF/Excel.
- 787 controls remain NOT TESTED physically.
- Production collection RPC/table absent; staging paused. Backup SHA, isolated restore, staging validation SHA and Owner approval reference missing. No production migration applied.
- Separate Super Admin app not implemented: no dedicated Admin Android APK or Windows EXE build target. The named earlier Admin requirements/prompt were not present in recovered branch or accessible file library; the 2 Jan Owner scope is recorded in PR129_MASTER_ACCEPTANCE_CHECKLIST_2027-01-02.md.
- No Vercel preview/production deployment; production aliases still serve the older UI branch.
- Google Search Console public URL not confirmed; Google Business Profile/review OAuth not active.
- Firebase push, Meta/WhatsApp/Instagram automation and CRM providers need credentials/approval.
- Separate Owner outstanding statement PDF sample is missing.
- Original Android signing key and Windows signing certificate unavailable.

## Handover and checklists
- PR129_MASTER_ACCEPTANCE_CHECKLIST_2027-01-02.md — consolidated PASS/FAIL/NOT TESTED/BLOCKED status and PAC/LEG mapping.
- PR129_UNIT_025_FINISH_CHECKPOINT_2027-01-02.md — code/test/build evidence and rollback instructions.
- RESUME_STATE.md — current branch head and next execution order.
- CURRENT-INTERACTIVE-CONTROL-INVENTORY.csv — 787 control rows; all NOT TESTED.
- The old 365-item 2.22.8 checklist is retained as a historical baseline; use the current master checklist for 2.22.22 status.

Do not merge, deploy, promote Vercel aliases, apply production migrations, reset production data or uninstall the existing business app on the basis of CI success alone.
