# PRIME AUTO CARE — MASTER ACCEPTANCE CHECKLIST
Date: 2 January 2027 · Candidate 2.22.23
Repository: `zaid404sec/zaid404sec` · PR #129 · Branch `work/pac-complete-implementation-20261227`
Current branch HEAD: `ef7895d92872b2fb70258af1a6b182ccb891b3af`

## Release decision
**DEVELOPMENT / UAT CANDIDATE ONLY — NOT APPROVED FOR PRODUCTION.**

PASS = supported by named automated or execution evidence. NOT TESTED = no sufficient real execution evidence. BLOCKED = a named schema, credential, backup, environment or approval gate is missing. CI success is not physical UAT.

## Latest CI evidence — run #1883 / 53304840366
| Item | Status | Evidence |
|---|---|---|
| Business Android APK 2.22.23 | PASS — CI build only | Artifact 18468626422; package `com.washdesk.carwash.v53`; DEBUG-signed |
| Business Windows installer 2.22.23 | PASS — CI build only | Artifact 18468458192; unsigned |
| Super Admin Android APK 2.22.23 | PASS — CI build only | Artifact 18468104717; package `com.primeautocare.superadmin`; DEBUG-signed |
| Super Admin Windows installer 2.22.23 | PASS — CI build only | Artifact 18467608998; unsigned |
| Source, full release and handover ZIP | PASS — packaging only | Artifacts 18469021283, 18468587656, 18468247617 |
| Purchase generated bundle and multi-line regressions | PASS — source/CI | Build validates generated browser bundle, totals, line movements, retry recovery and offline cache |
| PWA offline shell | PASS — source/CI | Cache v58 includes required purchase, service, attendance-message, marketing CRM and booking bundles |
| Admin UATX option | PASS — source/CI | Admin regression verifies route, Owner gate, read-only Run Checks action and pending UATX rollout |
| Public website checks | PASS | Workflow 936 / 53304840362 |
| Local AI package validation | PASS | Workflow run 53304840437 |
| Edge Function type-check | PASS | Edge job within run 53304840366 |

## Three reported issues
| Issue | Current status | Evidence / remaining work |
|---|---|---|
| Customer-wide payment / collection receipt | BLOCKED | Production transaction table and collect/reverse RPCs are absent. Migration 20261227000200 remains unapplied. |
| Multi-line Purchase says the module is unavailable | PASS — code/CI; real UAT NOT TESTED | Runtime recovery added; generated purchase bundle executed in regression with multi-line total and stock movements. Verify real Owner create/edit/cancel and stock/supplier persistence on Android and Windows. |
| Later/partial invoice payment does not save | BLOCKED in production | Source/disposable logic regression passes; same absent production collection table/RPC prevents real later receipts. |

## Database and migration
- Production project `jkjudmkqaebrgllemris` read-only check: `washdesk_customer_payment_transactions`, `washdesk_collect_customer_payment` and `washdesk_reverse_customer_payment` are absent.
- Staging project `yhoontzxjndajxxyljxa` is ACTIVE_HEALTHY, but the customer collection table/RPCs are also absent there. It has not completed collection migration validation.
- Migration release gate still requires real backup SHA-256, verified isolated restore proof, staging validation SHA-256 and auditable Owner approval reference.
- Do not invent hashes, bypass the SQL gate, or apply production DDL until evidence is verified. No production DDL or business-data writes occurred.

## Admin acceptance
| Area | Status | Evidence / remaining |
|---|---|---|
| Separate Owner-only Admin Android/Windows builds | PASS — CI build only | Artifacts 18468104717 and 18467608998 |
| UATX Test Centre entry | PASS — source/CI | Admin-only route is present and visible to the verified Owner |
| UATX Run Checks action | PASS — source/CI | Read-only tests inspect bundle presence and customer-payment schema; does not write business data |
| UATX rollout | PENDING | Deliberately not rolled out yet, as requested |
| Full A-to-Z Admin requirements | PARTIAL / NOT ACCEPTED | Existing Control Centre still links into shared modules; all dedicated controls, templates, theme management, website publishing/SEO, roles/devices and integration approvals are not complete/physically tested |
| Control-by-control Android/Windows UAT | NOT TESTED | Physical Owner acceptance still required |

## Other end-to-end acceptance
| Area | Status | Remaining proof |
|---|---|---|
| Real Purchase CRUD, supplier payments, stock persistence/cancellation | NOT TESTED | Owner transaction in approved test workspace |
| Later partial receipts, collection allocation and reversal in live app | BLOCKED | Requires safely installed production customer-collection schema |
| Receipt PDF/print/share | NOT TESTED | Physical Android/Windows test |
| Staff WhatsApp send and provider delivery | NOT TESTED | Real send/provider status; opening WhatsApp is not Sent |
| Firebase closed-app notifications | BLOCKED / NOT TESTED | Matching Firebase client config and secure sender credentials; device permissions |
| Google OAuth / Business Profile reviews / Meta automation | BLOCKED | Provider consent, scopes and live confirmation |
| Search Console verification | OWNER ACTION PENDING | Press Verify in the authenticated Search Console URL-prefix property |
| Payroll/advance live ledger and statements | NOT TESTED | Reconcile against Owner records and printed/PDF reports |
| Dashboard real data and financial reconciliation | NOT TESTED | Compare live date-filtered source records |

## Signing, installation and safety
- Both Android outputs are DEBUG builds; original production keystore is not configured. Do not install over the existing production-signed apps.
- Both Windows installers are unsigned; Authenticode publisher certificate is not configured.
- Use a separate test device and preserve existing app data. Do not uninstall or clear app data.
- The uploaded video showed Android notification access disabled and permissions not granted; device owner must enable the needed permissions in Android Settings.
- PR #129 stays OPEN / DRAFT / UNMERGED. No production promotion or migration was performed.
