# PAC-558 progress checkpoint — Part 1 continued

**Updated:** 28 December 2026 (Asia/Kolkata)  
**PR:** #129 Open/Draft/Unmerged · **Branch:** `work/pac-complete-implementation-20261227`  
**Candidate:** 2.22.12 · Android versionCode 22212 · package `com.washdesk.carwash.v53`  
**Current documentation checkpoint parent:** `f808646b00cbddc51071e7995ff6dd31bfbc21c4`

| Inventory | Total | YES | NO |
|---|---:|---:|---:|
| PAC master | 558 | 68 | 490 |
| Part 1 PAC assigned | 176 | 4 retained | 172 |
| LEG-360 | 360 | 9 | 351 |
| Part 1 LEG assigned | 106 | 2 retained | 104 |
| Owner-365 (separate) | 365 | 4 | 361 |
| Owner-365 Part 1 mapped scope | 120 | 2 retained | 118 |

PAC-558, LEG-360 and Owner-365 remain separate inventories. All 172 Part 1 PAC NO and 104 Part 1 LEG NO stay NO. The two Part 1 Owner-365 YES rows are retained; 118 mapped Owner rows remain NO. No source or CI result is promoted to acceptance.

## Part 1 source changes
- Integer-paise invoice calculation path used for new/edited invoices and PDF tax values; saved customer-linked receipts use the atomic collection RPC and reusable payment/idempotency identifiers; receipt method and new-vs-old outstanding recovery groups are separate.
- Stable-ID service display mapping preserves original service IDs and prices; six new bodywork/supply rows remain quote-required/inactive; Superbike remains quote-required; seven approved brand/service group labels are used in the invoice header and website enquiry copy.
- Customer create/edit persists new/edited numbers in +E.164; customer profile shows booking and saved invoice service history; CRM note changes/clears append actor/timestamp history.
- Source files and tests are committed on the existing PR branch. Exact-head 2.22.12 Android/Windows build and final artifact checksums remain pending; do not use 2.22.9 binaries as current.

## Part 1 remaining acceptance
1. Dashboard: isolated synthetic invoice/payment/reversal/expense reconciliation, date boundaries, drill-downs and cross-device totals.
2. Services: restored-staging backup, apply, complete row/rate/history comparison, public/desktop/mobile parity and rollback.
3. Billing: split/later/duplicate/concurrent/reversal/overpayment test cases and cross-device ledger/PDF/Excel parity.
4. CRM: normalized duplicate cases, role/RLS matrix, persisted note history, cross-device sync and large-history result paging.
5. PDF/share: statement sample, synthetic bill-wise reconciliation, Android/Windows output inspection, actual WhatsApp PDF attachment/caption/status/fallback.

## Owner/external gates
Staging project `yhoontzxjndajxxyljxa` is inactive. Service and customer-collection migrations remain unapplied. Original invoice sample recovered; separate outstanding-statement sample unavailable. Production writes/migrations, Vercel promotion, manual Owner UAT and merge are not performed. Android release keystore is still unavailable and Windows publisher signature is not verified.
