# PRIME AUTO CARE / WASHDESK — LIVE RELEASE HANDOVER UPDATE
Date: 2 January 2027
Status: Development candidate / Owner acceptance pending — NOT production approved.

This live section supersedes older statements below that say no Admin build target or no Vercel deployment exists. The historical version 2.22.22 handover remains below for audit history.

## Live source / PR state
- Repository: `zaid404sec/zaid404sec`
- PR #129: OPEN / DRAFT / UNMERGED
- Branch: `work/pac-complete-implementation-20261227`
- Base: `work/prime-auto-care-2.22.3-release`
- Last verified application + website source: `c80b94c72f140359847c6e7810da2e7099261e12`
- Last documentation checkpoints include Admin scope commit `00a3c7821d74ec927af0e7df05454d85bd8dffa0`, acceptance update `153e637f956582cc2540724d6f1bab3e3da53461` and resume update `1d601bcfb147923bc5885c7ad3124dcece5ee5a9`.
- Full Admin owner requirements are committed at `AI_HANDOVER/OWNER_ADMIN_CONTROL_CENTRE_REQUIREMENTS_2027-01-02.md`.
- Version 2.22.22; Business Android package `com.washdesk.carwash.v53`; Admin package `com.primeautocare.superadmin`.

## Latest CI evidence — workflow #1869
- Installer workflow #1869 / `53297472158`: SUCCESS for Business Android, Business Windows x64, Admin Android, Admin Windows x64, Edge Function type-check and complete source/release packaging.
- Public website checks #923 / `53297472155`: SUCCESS.
- Local AI / disposable PostgreSQL validation #598 / `53297472080`: SUCCESS.
- These are build/automated-test results, not physical Owner acceptance or production approval.

## Latest build artifacts
All GitHub artifacts expire 2 April 2027.

| Deliverable | Artifact ID | Extracted file SHA-256 / notes |
|---|---:|---|
| Business Android APK | 18465707513 | `4eabe26a0c7dc8f8143b9ff9f124aad265c07e98c9ac4ad13ca7544ead13ed6f`; DEBUG signed |
| Super Admin Android APK | 18465646641 | `2fdc7ae79591412c50e7ff6497e491de09ef28873d426e4fc9e7e32b8d2ba8df`; DEBUG signed |
| Business Windows installer | 18465501801 | reconstructed EXE SHA-256 `cd8ded7f8269c07309a3556333a45b79143708340046763cd5afa99140d5220c`; unsigned |
| Business Windows EXE split parts | 18466185061 + 18464569054 | Join first part + second part in order to reconstruct exact EXE; the extracted combined EXE above was verified as a PE/MZ executable |
| Super Admin Windows EXE | 18466275306 | Unsigned; download artifact ZIP from [workflow #1869](https://github.com/zaid404sec/zaid404sec/actions/runs/53297472158/artifacts/18466275306) and extract EXE |
| Project Source ZIP | 18465183202 | `ecee536437909ac36db87663fcb9c2a6c9c0531db2eda69dc659b0a841524f14` |
| Full Release ZIP | 18464774398 | Complete Business/Admin release bundle |
| Complete Project Handover ZIP | 18466340328 | Handover/checkpoints |
| Local AI Automation Setup | 18466101398 | Provider-dependent; not proof automations are enabled |

Do not install the Business debug APK over the existing production-signed Business app, uninstall it, or clear its data. Use a separate test device. The original Android signing key is not configured. Both Windows installers are unsigned; Windows may display a publisher warning.

## Website and Google Search Console — LIVE
- Existing Vercel project `prime-auto-care`, deployment `dpl_FtCujqeDmQweh1pW5xbEjed358Lo` READY.
- Existing production alias `https://prime-auto-care-sigma.vercel.app` points to this deployment.
- Homepage HTTP 200.
- Booking page HTTP 200.
- Google verification file HTTP 200 with exact body `google-site-verification: googledc93e5ae9fdb32b5.html`.
- `robots.txt` HTTP 200 and `sitemap.xml` HTTP 200.
- Owner still needs to open Google Search Console, select the URL-prefix property `https://prime-auto-care-sigma.vercel.app/`, and press Verify using HTML file method.
- The site has been deployed from the PR's static website files. It does not deploy the Business/Admin apps, apply Supabase migrations or enable OAuth/API providers.

## Admin build scope — important distinction
A separate Admin Android and Windows build target now exists and both CI build jobs passed in #1869. The generated Admin variant shares the existing Owner authentication/workspace model and links into current business modules. The current Admin landing/control-centre is not yet accepted as the full A-to-Z administration product requested by the Owner. Detailed Admin settings, complete working permissions, invoice/template designer, website controls, UI/UX theme editor, integrations and every requested module still require implementation and physical acceptance. Mark build PASS only; functional completeness NOT TESTED / PARTIAL.

## Remaining release blockers
- Production customer collection RPCs and transaction table are still absent. The migration `20261227000200_customer_level_outstanding_collections.sql` is not applied. Read-only Supabase inspection confirmed no matching collect/reverse functions and no transaction table.
- No Supabase staging branch exists. No verified backup SHA, isolated restore proof, staging validation hash or explicit production approval has been recorded. Do not apply migration to production until all gates pass and Owner explicitly approves.
- Physical Owner acceptance still required for Purchase save/edit/cancel/stock/supplier persistence, later invoice payments/receipts, staff attendance WhatsApp hand-off, dashboard values and PDF/Excel.
- 787 controls remain physically NOT TESTED; zero physically accepted.
- Real WhatsApp delivery, Google Business Profile/review OAuth, Firebase closed-app push and CRM/Meta automations remain blocked on provider credentials/permissions. Opening WhatsApp is not "Sent".
- Android APKs DEBUG signed; Windows EXEs unsigned. Production signing keys are not configured.
- Outstanding-statement sample PDF from Owner is still missing; PDF visual match remains blocked.
- PR is Draft/Open/Unmerged. Do not merge or claim production readiness from CI alone.

## Exact next tasks
1. Re-fetch live PR HEAD; preserve branch history. The documentation commits mean HEAD moves after each doc update.
2. Verify final #1869 artifact and package hashes from complete release; provide download links and installation warnings.
3. Finish backup/restore and create or obtain approved staging procedure; apply collection migration only in staging first.
4. Do not apply production migration without Owner's explicit approval.
5. Perform Owner device UAT for the critical Purchase, invoice payment, receipt, attendance and payroll flows.
6. Continue full Admin functionality and update all checklists honestly.
7. Keep one-unit commit/test/checkpoint/rollback discipline.

---

## Historical handover record — version 2.22.22
The previous handover below is retained for audit trail only. Any statements below about missing Admin build targets, missing Vercel deployment or unconfirmed Search Console URL are superseded by the live update above.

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
