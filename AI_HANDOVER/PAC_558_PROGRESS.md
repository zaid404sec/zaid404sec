# PAC-558 progress checkpoint — Part 1 corrective source commit

**Updated:** 28 December 2026 (Asia/Kolkata)  
**PR:** #129 Open/Draft/Unmerged · **Branch:** `work/pac-complete-implementation-20261227`  
**Source checkpoint:** `53d9d30ccd2164375f98b647eb0eef651150eeb8`  
**Candidate:** 2.22.12 · Android versionCode 22212 · package `com.washdesk.carwash.v53`  
**Build:** [workflow #52325700291](https://github.com/zaid404sec/zaid404sec/actions/runs/52325700291) — queued at documentation time. Last fully verified build is #52317646856 on predecessor head 1637a264a00b3aa02ae5feac51cbf866bf0bab02.

| Inventory | Total | YES | NO |
|---|---:|---:|---:|
| PAC master | 558 | 68 | 490 |
| Part 1 PAC assigned | 176 | 4 retained | 172 |
| LEG-360 | 360 | 9 | 351 |
| Part 1 LEG assigned | 106 | 2 retained | 104 |
| Owner-365 (separate) | 365 | 4 | 361 |
| Owner-365 Part 1 mapped | 120 | 2 retained | 118 |

All 172 Part 1 PAC NO / 104 Part 1 LEG NO / 118 mapped Owner-365 NO remain NO. No feature was marked accepted from source or CI alone.

## Corrective source batch

- Fixed service rollback mapping mismatch: Floor Mat Supply now uses the exact en-dash label in the forward and rollback migration.
- Added `pac-part1-guards-regression.mjs` and included it in `npm run validate`. The regression compares all 25 stable service names across forward/rollback and exercises E.164 duplicate-phone normalization, client add/edit guards and the server-side unique-customer guard.
- Focused local regressions passed: Part 1 billing/customer profile; Part 1 guard parity; PAC release; customer payment; backup; staff advance; CRM hardening; immutable prompt verifier; website link crawl; public website checks; AI CRM regression.
- Local `validate-app.mjs` could not be run because the extracted source package had no installed `esbuild`; `npm ci` timed out in the temporary workspace. Current-head CI is authoritative; predecessor full build #52317646856 passed. Fresh run #52325700291 is queued.

## Remaining Part 1 NO gates

Dashboard financial reconciliation and device parity; service migration backup/restore/staging forward+rollback execution and full saved-catalogue parity; invoice/collection concurrency, split/later receipt, reversal and overpayment staging; CRM/RLS/persistence cross-device acceptance; original outstanding-statement sample; PDF ledger reconciliation, phone/laptop visual inspection, WhatsApp actual-file handoff and Owner UAT. Supabase staging remains inactive. No production SQL/data write, migration, Vercel promotion or PR merge was performed.
