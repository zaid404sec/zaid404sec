# PRIME AUTO CARE — MASTER ACCEPTANCE CHECKLIST
Date: 2 January 2027
Repository: zaid404sec/zaid404sec · PR #129 · Branch work/pac-complete-implementation-20261227
Live PR head: ab2252fcca53974acdb0e2e650ee1b61b0e01f54
Candidate: 2.22.22 · Android package com.washdesk.carwash.v53

## Release decision
**Development candidate only — NOT APPROVED FOR PRODUCTION.**

PASS means tested with named evidence. FAIL means tested and failed on this candidate. NOT TESTED means no sufficient execution evidence. BLOCKED means a named external credential, sample, environment or Owner approval is missing.

## Current CI evidence
| Item | Status | Evidence |
|---|---|---|
| Existing PR recovered and advanced without force-push | PASS | PR #129; live head ab2252fcca53974acdb0e2e650ee1b61b0e01f54 |
| Application validation and business regression suite | PASS | Installer workflow #1853 / 53287392545 |
| Android APK build and manifest verification | PASS | com.washdesk.carwash.v53, versionName 2.22.22, versionCode 22222 |
| Windows x64 installer packaging | PASS | Windows EXE job in #1853 |
| Google Reviews / Booking Edge Function type-check | PASS | Edge job in #1853 |
| Disposable CRM/payment/vehicle/worker PostgreSQL suite | PASS | Local AI validation #580 / 53287392552; payment FIFO, idempotency, reversal and Owner-RLS included |
| Public 3D site / booking read-only smoke | PASS | Website Checks #907 / 53287392587 |
| Source ZIP and full release ZIP assembly | PASS | Artifacts from workflow #1853; PR head and checkout SHA recorded in manifest |
| Inner APK/EXE and archive checksums | PASS | Recomputed after extraction; same hashes in release manifest/SHA256SUMS |

## Functional acceptance
| Area | Status | Evidence / next acceptance |
|---|---|---|
| Multi-line purchase data model, line-wise validation and packaging guards | PASS | Source regressions and Android/Windows npm validation passed in #1853. |
| Real Purchase create/edit/payment/cancel and stock/supplier persistence | NOT TESTED | Needs Owner session and real Android/Windows workflow test in approved non-production workspace. |
| Purchase mobile columns, filters and action hit-testing | NOT TESTED | No physical phone/tablet/Windows layout test performed. |
| Existing invoice later partial payments, FIFO/manual allocation and retry idempotency | PASS | Disposable PostgreSQL acceptance passed in #580; source regression passed in #1853. |
| Customer payment reversal and Owner-only RLS | PASS | Tested in disposable PostgreSQL; production schema unchanged. |
| New per-payment print/save receipt control | PASS | Runtime source fixture covers whole collection amount, multi-invoice allocations, balances and reversed-payment rejection; full validation passed in #1853. |
| Receipt print dialog, PDF visual layout and real printer/share handoff | NOT TESTED | Requires Owner device/desktop acceptance and supplied statement sample. |
| Production payment RPCs and transaction table | BLOCKED | Production lacks washdesk_collect_customer_payment, washdesk_reverse_customer_payment and washdesk_customer_payment_transactions. Staging is paused; backup/restore evidence and explicit approval are absent. |
| Legacy Owner/canonical membership authorization | PASS | Synthetic PostgreSQL Owner-RLS/identity regression passed; production authorization was not changed. |
| Attendance message queue/templates/status safeguards | PASS | Source regression passed; opening WhatsApp is not counted as sent. |
| Staff selection, personalized preview, real WhatsApp send/delivery | NOT TESTED | No real send was made. Meta/WhatsApp credentials and approved templates remain unavailable. |
| Staff advance recovery/reversal/refund and date-aware payroll reporting | PASS | Source regressions and daily/monthly PDF/Excel export checks passed in #1853. |
| Real payroll/advance reconciliation against Owner books | NOT TESTED | No manual Owner financial reconciliation or physical document review. |
| Dashboard date-aware calculations and drill-down handlers | PASS | Source regression passed in #1853. |
| Dashboard figures reconciled and accepted against current Owner records | NOT TESTED | No current Owner UAT; no live financial totals are asserted here. |
| Business Android APK v2.22.22 generated and package/version verified | PASS | Debug variant; version and application ID checked in CI. |
| Android installation/update, data continuity and physical controls | NOT TESTED | Do not uninstall or install over the current app until signing/data continuity is verified. |
| Business Windows x64 installer v2.22.22 generated and PE/NSIS verified | PASS | Unsigned development installer; artifact extracted and SHA-256 recomputed. |
| Windows installation, Owner sign-in, controls, upgrade/rollback and data retention | NOT TESTED | No physical Windows Owner UAT. |
| Separate Super Admin Android APK | NOT TESTED | No separate Admin project/APK target exists in current branch. |
| Separate Super Admin Windows x64 EXE | NOT TESTED | No separate Admin project/EXE target exists in current branch. |
| Connected Admin screens and permissions for requested modules | NOT TESTED | No connected separate Admin Control Centre has been implemented. Business Owner UI is not a substitute. |
| Earlier Admin Requirements / Coding AI Master Prompt file | BLOCKED | Named files were not found in the recovered branch or accessible file library. The current Owner message scope is preserved here. |
| Main website and booking source checks | PASS | Candidate source/link/asset/read-only availability checks passed in #907. |
| Vercel preview/production deployment | NOT TESTED | CI did not deploy or promote aliases; production aliases still serve the older UI branch. |
| Search Console verification file in website source | PASS | Exact verification HTML file is committed in branch source. |
| Public Search Console URL verification | BLOCKED | Public unauthenticated byte-exact HTTP 200 not established; an earlier checkpoint recorded HTTP 404. |
| Google Business Profile / Google review sync | BLOCKED | Google API/OAuth access and verified review feed not configured. |
| Firebase closed-app push | BLOCKED | v53 google-services config/build secret and Firebase sender credential absent. Local/foreground notifications do not prove closed-app push. |
| CRM anti-bot, third-party lead and Meta/Instagram automation | BLOCKED | Provider credentials, webhooks, approved templates and consent gates not verified. |
| Production backup/restore and safe migration | BLOCKED | Verified backup SHA-256, isolated restore proof, staging validation hash and explicit Owner approval absent. No production migration applied. |
| Android production signing | BLOCKED | Original production keystore not configured; APK is debug-signed. |
| Windows Authenticode publisher signing | BLOCKED | No publisher certificate configured; EXE is unsigned. |
| Physical interaction test of all controls | NOT TESTED | 787 rows: Android 787 NOT TESTED; Windows 782 NOT TESTED + 5 Android-only N/A; zero physically accepted. See docs/functional-audit/button-inventory.csv. |
| Outstanding statement PDF visual comparison | BLOCKED | Separate Owner outstanding-statement sample remains unavailable. |
| PR merge / production promotion | BLOCKED | PR remains open/draft; no production deployment, migration or business-data mutation. |

## Separate inventories — denominators are not merged
| Inventory | Existing accepted | Remaining unaccepted | Current status |
|---|---:|---:|---|
| Owner 365-item checklist | 4 (PAC-361..PAC-364) | 361 | Keep the 361 as NOT TESTED / not accepted in the legacy checklist. |
| Part 1 PAC assigned subset | 4 retained YES | 172 NO | Keep all 172 unaccepted; triage below. |
| Part 1 LEG assigned subset | 2 retained YES | 104 NO | Keep all 104 unaccepted; triage below. |
| Interactive-control inventory | 0 physically accepted | 787 | Every row NOT TESTED; five Windows N/A rows are Android-only dock controls. |

### Part 1 PAC remaining-172 triage
| Rows | Current evidence classification | Status |
|---|---|---|
| PAC-056..069 and PAC-072..075 (18) | Date-aware dashboard/drill-down source and regression exist; live-record Owner and cross-device acceptance does not. | NOT TESTED |
| PAC-076..119 and PAC-121 (45) | Service catalogue/display/migration source exists; backup, staging apply/rollback and full catalogue/booking acceptance are absent. | BLOCKED |
| PAC-122..133 and PAC-135..189 (67) | Invoice/payment/collection source and disposable PostgreSQL tests exist, including partial, FIFO/manual, idempotency and reversal. | BLOCKED for production RPC/migration; Owner app acceptance NOT TESTED |
| PAC-190..207 (18) | CRM/RLS/duplicate-mobile source checks exist; provider-backed lead persistence and device acceptance not evidenced. | NOT TESTED; external provider setup separately BLOCKED |
| PAC-330..353 (24) | Outstanding PDF source/fallback exists. | BLOCKED because the separate statement sample is missing; PDF visual/device/share test not performed. |

### Part 1 LEG remaining-104 triage
| Rows | Current evidence classification | Status |
|---|---|---|
| LEG-001..048 and LEG-051..091 (89) | Service/billing/collection source changes and some regressions exist, but legacy rows have not passed end-to-end Owner device/workspace acceptance. | NOT TESTED; any production migration is separately BLOCKED |
| LEG-248..262 (15) | Statement/PDF code exists but standalone Owner outstanding-statement sample is absent. | BLOCKED |

This is a best-effort classification from the recovered Part 1 checkpoint and source/CI evidence. It does not change any historical YES/NO row. Where exact row evidence is insufficient, keep the row unaccepted.

## Next work
1. UNIT-026: obtain Owner-approved backup and isolated restore evidence; activate/use staging through its approved procedure and test only in staging. Stop before production pending explicit approval.
2. UNIT-027: physical Owner UAT on Android and Windows for purchase, invoice later payments, receipt print/save, attendance handoff, dashboard drill-down, PDF/Excel and install/data continuity.
3. Continue P1 invoice template/statement and customer selector work; recover the missing Owner statement sample.
4. Implement a separate secure Super Admin app against the same business backend, authenticated by the single existing Owner identity with server-side permission enforcement. No Admin APK/EXE exists yet.
5. Verify website deployment, Search Console and Google/provider connections only with the needed credentials and Owner approval.

No production migration, production data write, PR merge, force-push, Vercel alias change, external customer message or existing-app uninstall was performed.
