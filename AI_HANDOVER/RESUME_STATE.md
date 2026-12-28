# PRIME AUTO CARE — RESUME STATE

**Repository:** https://github.com/zaid404sec/zaid404sec  
**PR:** [#129](https://github.com/zaid404sec/zaid404sec/pull/129) — Open / Draft / Unmerged  
**Branch:** `work/pac-complete-implementation-20261227`  
**Previous code head before this documentation checkpoint:** `f808646b00cbddc51071e7995ff6dd31bfbc21c4`  
**Candidate:** 2.22.12 · Android versionCode 22212 · package `com.washdesk.carwash.v53`  
**Updated:** 28 December 2026 (Asia/Kolkata)

## Current Part 1 source checkpoint

The existing PR #129 source has been continued without resetting, rebasing or replacing commits. Part 1 source additions include:
- Shared integer-paise invoice/edited-invoice/PDF calculations, customer-linked atomic collection RPC with stable retry/idempotency identifiers, and dashboard posted receipt method/recovery classification (existing code baseline e12b24321da455c7488546d0da9e24f6a5d3b39d).
- Stable-ID service display mappings, inactive/quote-required service guard, public booking display mapping, and seven approved service-group invoice/public labels. The additional-supplies stable ID uses the approved label; Tyre & Rim is currently a display/enquiry fallback only, not a new priced catalogue row.
- Customer create/edit stores new/edited phone values as +E.164 while leaving historic records untouched; customer profile exposes invoice/service/booking timelines; profile and CRM notes append actor/timestamp history, including edits/clears. Source commits include be2754bcb3ac1fc2ed126f09e7cd070ddb44eb66, 9d18fb4e57c74db14bccb9d6bb0d618eb152193c and 365d81ea0e09d140155ba911e2eadfb449c5da21.
- Package metadata is 2.22.12. Build gates are still being re-run after the latest regression and seven-group banner updates. Do not treat an older 2.22.9 APK/EXE as the current 2.22.12 candidate.

## Separate inventories

| Inventory | Total | YES | NO |
|---|---:|---:|---:|
| PAC master | 558 | 68 | 490 |
| Part 1 PAC assigned | 176 | 4 retained | 172 |
| LEG-360 | 360 | 9 | 351 |
| Part 1 LEG assigned | 106 | 2 retained | 104 |
| Owner-365 (separate list) | 365 | 4 | 361 |
| Owner-365 Part 1 mapped scope | 120 | 2 retained | 118 |

The three inventories have separate IDs and denominators. No Part 1 NO requirement was promoted to YES.

## Part 1 NO classifications

- Dashboard (18): source reporting/date/method separation exists; isolated synthetic invoice/payment/reversal/expense reconciliation and cross-device parity remain.
- Services (45): stable-ID display/migration and public labels exist; staging backup/apply/rollback, rate/ID/history preservation and full surface parity remain. Tyre & Rim remains enquiry/display-only pending stable row/Owner approval; no price was invented.
- Billing and collections (67): paise-safe save/edit/receipt source and atomic retry-safe collection exist; split/later/duplicate/concurrent/reversal/overpayment and PDF/Excel ledger-parity staging remain.
- Customer CRM (18): E.164 create/edit, note audit history and profile booking/service timelines exist; normalized duplicate, role/RLS, backend persistence and cross-device acceptance remain.
- PDF sample blockers (2): invoice sample recovered; separate outstanding-statement sample unavailable.
- Invoice/PDF/share (22): generator and share paths exist; actual output reconciliation, rendering, Android/Windows physical view, actual WhatsApp attachment/status/fallback and Owner review remain.

## External blockers / release gates

- Supabase production project `jkjudmkqaebrgllemris` remains read-only in this continuation. No production data write or migration was performed.
- Supabase staging project `yhoontzxjndajxxyljxa` is INACTIVE/paused. No backup, restore, isolated fixture validation or migration apply was performed.
- Customer collection and service-catalogue migrations remain unapplied. Required backup/restore evidence and Owner approval gates remain.
- Android production signing keystore remains unavailable; previous APKs were debug-signed. Windows publisher signature was not verified. No 2.22.12 APK/EXE is approved for use until a matched current-head build and binary verification complete.
- No physical Android/Windows testing, manual Owner UAT, outbound customer message, Vercel production promotion or PR merge.

## Protected Part 5 AI prompt

Both `AI_HANDOVER/ORIGINAL_AI_MARKETING_DIRECTIVE.md` and `AI_HANDOVER/ORIGINAL_AI_MARKETING_CRM_PROMPT_VERBATIM.md` must remain byte-for-byte unchanged. Their Git blob SHA is `1a761c5fecbd3e1d56b5466dd093a4cb2d7c3204`; source file SHA-256 is `a865f85e75f75f5189cac6d66ed3eb2f098496e4de8fa61be244f78806732c40`. Customer-facing chatbot and WhatsApp automation remain assigned to Part 5.

## Next exact action

Continue Part 1 staging-independent source/regression implementation, finish the exact-head 2.22.12 Android/Windows build and binary verification, then proceed to Part 2 as a separate checkpoint. Keep staging/production migration, signing, deployment and Owner UAT gates pending.
