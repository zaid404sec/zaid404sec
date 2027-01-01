# Functional Interaction Test Matrix

**Project:** PAC-PR129-20261229 · **Batch:** BATCH-001 · **Priority:** P0  
**Baseline PR head at this batch:** df51dc6e126a99066fde635c264a473a216941a8

## Status rule

PASS requires actual execution and result verification. Source inspection, handler-name matching, mocked rendering and CI compilation cannot produce PASS. Every inventoried control starts NOT TESTED.

## Inventory totals

| Control type | Source declarations |
|---|---:|
| BUTTON | 308 |
| FORM | 41 |
| INPUT | 265 |
| SELECT | 63 |
| TEXTAREA | 20 |
| **TOTAL** | **697** |

## Module matrix

| Module / Screen | Inventoried controls | Android | Windows |
|---|---:|---|---|
| Android Bottom Navigation | 5 | NOT TESTED | NOT TESTED |
| Bookings | 62 | NOT TESTED | NOT TESTED |
| Business Assistant / AI | 16 | NOT TESTED | NOT TESTED |
| CRM / AI Marketing | 50 | NOT TESTED | NOT TESTED |
| Customers / Vehicles | 64 | NOT TESTED | NOT TESTED |
| Dashboard | 19 | NOT TESTED | NOT TESTED |
| Expenses / Cash Out | 20 | NOT TESTED | NOT TESTED |
| Inventory | 27 | NOT TESTED | NOT TESTED |
| New Bills / Invoices / Payments | 127 | NOT TESTED | NOT TESTED |
| Offers / WhatsApp | 9 | NOT TESTED | NOT TESTED |
| Purchases | 22 | NOT TESTED | NOT TESTED |
| Reports / PDFs | 6 | NOT TESTED | NOT TESTED |
| Services / Packages | 27 | NOT TESTED | NOT TESTED |
| Shared Navigation / Modal / Other | 84 | NOT TESTED | NOT TESTED |
| Staff / Attendance | 107 | NOT TESTED | NOT TESTED |

## Required end-to-end tests

| Area | Android | Windows | Evidence required |
|---|---|---|---|
| Side navigation | NOT TESTED | NOT TESTED | Every menu route opens matching content; title, active item and page agree. |
| Bottom navigation | NOT TESTED | N/A | Every dock entry opens the correct page; More opens side navigation. |
| Click dispatcher | NOT TESTED | NOT TESTED | Actual DOM clicks; handler runs once; sync/async errors captured. |
| Form actions | NOT TESTED | NOT TESTED | Add/Edit/Save submit once; Cancel/Close/Remove do not submit unexpectedly. |
| Bookings | NOT TESTED | NOT TESTED | Website booking persists once, appears with correct details, filters and Accept/Decline persist. |
| Billing / invoices | NOT TESTED | NOT TESTED | Search, save, payment, reversal/refund, cancel/delete and ledger reconciliation. |
| Customers / vehicles | NOT TESTED | NOT TESTED | Search/select/add/edit, profile history, outstanding and payment history. |
| CRM / AI Marketing | NOT TESTED | NOT TESTED | Real Supabase RLS/Realtime, record writes and URL launchers; no mock data. |
| Services / packages | NOT TESTED | NOT TESTED | Add/edit/archive, stable IDs and quote/rate guards. |
| Inventory / purchases | NOT TESTED | NOT TESTED | Edit/delete guards, stock movement and purchase/cash recalculation. |
| Expenses / cash out | NOT TESTED | NOT TESTED | Add/edit/cancel/delete, month filters and ledger recalculation. |
| Staff / attendance | NOT TESTED | NOT TESTED | Attendance, selected-recipient messages, payroll and advance recovery. |
| Reports / PDFs | NOT TESTED | NOT TESTED | Export/share actual file and reconcile with source ledger. |
| Business Assistant / AI | NOT TESTED | NOT TESTED | Prompt submit, result/error display and read-only limits. |
| Settings / backups | NOT TESTED | NOT TESTED | Session, sync, backup export, gated restore and rollback. |



## BATCH-002 source-harness result (not device acceptance)

| Scenario | Node source harness | Android physical device | Windows physical app |
|---|---|---|---|
| Central delegated click registration | PASS | NOT TESTED | NOT TESTED |
| Booking page state transition | PASS | NOT TESTED | NOT TESTED |
| Booking render target / page identity | PASS | NOT TESTED | NOT TESTED |
| Top title and active nav match rendered page | PASS | NOT TESTED | NOT TESTED |
| Backend booking query and record visibility | NOT TESTED | NOT TESTED | NOT TESTED |
| Accept / Reject persistence | NOT TESTED | NOT TESTED | NOT TESTED |

CI output for BATCH-002: `PASS: inventory coverage (639 controls) and actual-source delegated click -> setPage -> render navigation.` This executes source functions with a stub DOM and is not evidence of physical touch input, Android overlays or persisted backend actions.


## Source inspection correction and BATCH-003 scope

- The main app delegated click dispatcher, side navigation, modal and hamburger listeners are installed once during startup; BATCH-002 executed the actual click -> setPage() -> render() path under a stub DOM.
- wirePage() is per-render and binds page-specific controls. It contains one narrow repeated document submit listener for the Staff Attendance Messaging settings form; this particular listener will receive an idempotency guard and regression in BATCH-003.
- The supplied recording's header/content mismatch remains NOT TESTED against a known current APK on a physical device.


## BATCH-003 source-harness evidence (CI run #1435)

| Scenario | Source harness / CI | Android physical device | Windows physical app |
|---|---|---|---|
| Single navigation owner (no per-render duplicate) | PASS | NOT TESTED | NOT TESTED |
| One render for one delegated navigation click | PASS in current CI app-validation step | NOT TESTED | NOT TESTED |
| Prevent implicit native submit for delegated action buttons | PASS in current CI app-validation step | NOT TESTED | NOT TESTED |
| Actual Bookings renderer and route/content diagnostics | Existing source-harness assertions retained; CI app-validation step passed | NOT TESTED | NOT TESTED |
| All 56 literal data-action tokens mapped to dispatcher branches | PASS — static source mapping only | NOT TESTED | NOT TESTED |
| Every control in the 639-row inventory | NOT TESTED | NOT TESTED | NOT TESTED |
| Booking persistence and Accept/Decline | NOT TESTED | NOT TESTED | NOT TESTED |
| Financial save/edit/delete/reversal reconciliation | NOT TESTED | NOT TESTED | NOT TESTED |

Run #1435: https://github.com/zaid404sec/zaid404sec/actions/runs/52586701115. Android source validation and booking Edge Function checks passed; APK and Windows installer jobs were still running when this matrix update was made. The source harness is not device acceptance.


## BATCH-004 — Booking workflow source regression and inventory expansion

- Added two source controls to the inventory, both remain NOT TESTED:
  - `PAC-BUTTON-HTML-0270`: booking-row **View details** action.
  - `PAC-BUTTON-HTML-0271`: booking-details **Close details** action.
- Updated source declaration inventory totals: 286 buttons, 36 forms, 244 inputs, 60 selects and 15 textareas = **641** declarations. Five generated Android dock buttons are included in the overall button total.
- Booking source regression currently exercises:
  - Actual Bookings renderer with pending, confirmed and rescheduled sample records.
  - Today / Waiting confirmation / Confirmed / Active filter configuration.
  - Actual details dialog function and its customer, mobile, vehicle, service, date and notes content.
  - Active filter API mapping to both confirmed and rescheduled status rows.
  - Atomic status RPC and permission check source path for Accept / Reject.
  - In-flight booking refresh queue and latest-filter result replacement.
- This test is a Node source harness with controlled dependencies. It is not a production booking creation, physical Android click, Windows runtime, or FCM delivery test.
- Physical device controls fully tested and accepted so far: **0 / 641**. All inventory status cells remain NOT TESTED until platform-specific end-to-end evidence exists.
- Production read-only snapshot at this checkpoint: 24 booking rows (2 pending, 14 completed, 4 cancelled, 4 rejected); 50 notification events; 9 booking-created events in the last 30 days; 0 active push tokens; 0 active booking devices. No production writes were performed.


## BATCH-004 source-harness evidence — latest tested source checkpoint

Latest tested source commit: `b6abfcb2fb38a2cbc630a9332e2f044be9f9f27d`  
CI run #1459: https://github.com/zaid404sec/zaid404sec/actions/runs/52590294045

| Scenario | Source harness / CI | Android physical device | Windows physical app |
|---|---|---|---|
| Booking details renderer and modal fields | PASS — actual function executed with a controlled booking record | NOT TESTED | NOT TESTED |
| One details action per returned booking ID | PASS — rendered IDs compared with sample records | NOT TESTED | NOT TESTED |
| Owner Accept / Decline handler | PASS — actual client handler invoked; status, ID, decline reason and post-save refresh asserted | NOT TESTED | NOT TESTED |
| Active filter server mapping | PASS — actual booking API source checked for confirmed + rescheduled | NOT TESTED | NOT TESTED |
| In-flight filter refresh | PASS — actual loader executed with deferred responses; latest filter result wins | NOT TESTED | NOT TESTED |
| All 56 literal data-action tokens have dispatcher branches | PASS — static source mapping only | NOT TESTED | NOT TESTED |
| Form-contained buttons have explicit types | PASS — source regression checks all form blocks; 18 legacy implicit submit types made explicit | NOT TESTED | NOT TESTED |
| Entire 641-control inventory end-to-end | NOT TESTED | NOT TESTED | NOT TESTED |
| Real booking created by website and persisted once | NOT TESTED | NOT TESTED | NOT TESTED |
| Accept / Decline transaction persisted in live backend | NOT TESTED | NOT TESTED | NOT TESTED |
| Remote/background FCM delivery and tap deep-link | BLOCKED — Firebase Android config absent; live read-only query had zero active tokens/devices | NOT TESTED | NOT TESTED |
| Financial CRUD and ledger reconciliation | NOT TESTED | NOT TESTED | NOT TESTED |

### Current source inventory

| Control type | Rows | Functional status |
|---|---:|---|
| Buttons (including five generated Android dock controls) | 286 | NOT TESTED end-to-end |
| Forms | 36 | NOT TESTED end-to-end |
| Inputs | 244 | NOT TESTED end-to-end |
| Selects | 60 | NOT TESTED end-to-end |
| Textareas | 15 | NOT TESTED end-to-end |
| **Total** | **641** | **0 / 641 physically accepted** |

A source-harness PASS means the extracted source function was executed with controlled dependencies; it does not prove that a native touch/mouse event is delivered, the real authenticated backend accepts the operation, or the production record is persisted.


## BATCH-005 — audited expense void and ledger exclusion

| Scenario | Node source harness | Android physical device | Windows physical app |
|---|---|---|---|
| Void an operating/personal expense with required reason | PASS — actual expense-void source handler and isolated fixture executed in run #1476; this is not Android/Windows device acceptance. | NOT TESTED | NOT TESTED |
| Duplicate void attempt is blocked | Added regression; pending CI | NOT TESTED | NOT TESTED |
| Salary and Staff Advance entries are blocked from Expenses void action | Added regression; pending CI | NOT TESTED | NOT TESTED |
| Save failure restores exact previous expense row | Added regression; pending CI | NOT TESTED | NOT TESTED |
| Voided expenses excluded from active dashboard, assistant, payroll and reports | Source checks added; expense-void regression reached and passed in run #1476; full current-head suite pending. | NOT TESTED | NOT TESTED |
| Voided expense remains visible in monthly history with original amount, reason and actor | Source checks added; pending CI | NOT TESTED | NOT TESTED |
| Full 645-control inventory end-to-end | NOT TESTED | NOT TESTED | NOT TESTED |

### Inventory after BATCH-005 source additions

| Control type | Rows | Functional status |
|---|---:|---|
| Buttons (including five generated Android dock controls) | 288 | NOT TESTED end-to-end |
| Forms | 37 | NOT TESTED end-to-end |
| Inputs | 244 | NOT TESTED end-to-end |
| Selects | 60 | NOT TESTED end-to-end |
| Textareas | 16 | NOT TESTED end-to-end |
| **Total** | **645** | **0 / 645 physically accepted** |

New inventory items PAC-BUTTON-HTML-0272/0273, PAC-FORM-HTML-0037 and PAC-TEXTAREA-HTML-0016 all remain NOT TESTED.


### BATCH-005 financial regression execution update — 30 December 2026

| Scenario | Node source harness / CI | Android physical device | Windows physical app |
|---|---|---|---|
| Part 1 billing/customer/payment baseline suite | PASS in run #1476 | NOT TESTED | NOT TESTED |
| Expense void with required reason, audit retention and recalculation | PASS in run #1476 using actual handler and isolated fixture | NOT TESTED | NOT TESTED |
| Duplicate void, Salary/Staff Advance guard and failed-save rollback | PASS in run #1476 using actual handler and isolated fixture | NOT TESTED | NOT TESTED |
| Purchase cancellation + compensating stock movement | PASS — actual handler source/isolated fixture in CI #1479; the fixture supplies deterministic `id()` and validates the actual success notice | NOT TESTED | NOT TESTED |
| Inventory archive/restore and complete finance regression sequence | PASS — actual handler source/isolated fixture in CI #1479, including rollback/history safeguards | NOT TESTED | NOT TESTED |
| Booking Edge Function type-check + read-only availability smoke | PASS in run #1476 | NOT TESTED | NOT TESTED |
| Entire 645-control inventory | NOT TESTED | NOT TESTED | NOT TESTED |

**Important:** these Node harness results exercise extracted application source with controlled/in-memory dependencies. They do not constitute real Supabase transaction tests, platform UI acceptance or production ledger reconciliation. No control-level status is promoted to PASS from these harness results.


## BATCH-005 — current-head CI evidence

**Source:** `6fbeafba74d8f3563ba969086c9429907932c8b4` · **CI run #1479:** https://github.com/zaid404sec/zaid404sec/actions/runs/52679287565 — overall SUCCESS.

| Scenario | Source harness / CI | Android physical device | Windows physical app |
|---|---|---|---|
| Full `npm run validate` sequence | PASS on `6fbeafba74d8f3563ba969086c9429907932c8b4` in CI #1479 | NOT TESTED | NOT TESTED |
| Expense void: reason, duplicate guard, salary/staff-advance protection, failed-save rollback, active-total exclusion | PASS — actual application handler with isolated fixture | NOT TESTED | NOT TESTED |
| Invoice cancellation and ordinary receipt reversal | PASS — actual application handlers with isolated fixtures | NOT TESTED | NOT TESTED |
| Supplier purchase cancellation and compensating stock reversal | PASS — actual application handler with deterministic fixture `id()`; actual success message asserted | NOT TESTED | NOT TESTED |
| Inventory archive/restore and rollback/history safeguards | PASS — actual application handlers with isolated fixtures | NOT TESTED | NOT TESTED |
| Staff salary aggregation / payroll VM tests | PASS after validator included the actual `expenseIsVoided()` and `activeExpenses()` helper source | NOT TESTED | NOT TESTED |
| Booking Edge Function type-check | PASS in CI #1479 | NOT TESTED | NOT TESTED |
| Public booking configuration/availability smoke | PASS — read-only check only; no booking created | NOT TESTED | NOT TESTED |
| Android APK package/version/WhatsApp plugin validation | PASS — package `com.washdesk.carwash.v53`, version 2.22.20, versionCode 22220 | NOT TESTED | N/A |
| Windows NSIS x64 installer build | PASS — packaging only; installer unsigned | N/A | NOT TESTED |
| Full 645-control functional inventory | NOT TESTED; all rows retain NOT TESTED status | NOT TESTED | NOT TESTED |

**Important:** these source regressions execute application functions with controlled/in-memory dependencies. They do not prove live Supabase transactions, production ledger reconciliation, actual Android touch/mouse events, physical Windows behavior, real booking creation/synchronization or remote push delivery.

### BATCH-005 artifact metadata

- APK: 57,846,907 bytes; SHA-256 `294753516ff02dce4f452a45a3f4c09cf9b62dba3eabadba911c3545e7411c13`; debug-signed; not an in-place update candidate absent certificate compatibility verification.
- Windows x64 NSIS: 107,741,324 bytes; SHA-256 `e1ed011f585e52e48f21b3eb9e52c654e869fdaaf5ed592772ccf2dacc61449b`; unsigned.
- Both artifacts are from the same source commit `6fbeafba74d8f3563ba969086c9429907932c8b4` / workflow #1479.
- All 645 control rows remain NOT TESTED; 0 / 645 physically accepted.


## UNIT-012 additions — Customer Vehicle Management coverage (all NOT TESTED)

| Test | Android | Windows | Persistence / history | Status |
|---|---|---|---|---|
| Edit registration/model/type/region | NOT TESTED | NOT TESTED | Stable ID; audit before/after; old invoice snapshots unchanged | NOT TESTED |
| Reject duplicate registration | NOT TESTED | NOT TESTED | Active normalized uniqueness; edit self-exclusion | NOT TESTED |
| Remove/archive sold vehicle | NOT TESTED | NOT TESTED | Inactive/tombstone with actor/time/reason; linked history retained | NOT TESTED |
| Active bill/booking/loyalty selectors exclude archived vehicle | NOT TESTED | NOT TESTED | Archived item absent from new operations | NOT TESTED |
| Restore archived vehicle | NOT TESTED | NOT TESTED | Block conflict; synchronize archive state | NOT TESTED |
| Permanent vehicle delete dependency guard | NOT TESTED | NOT TESTED | Owner-only; block and enumerate protected downstream links | NOT TESTED |
| Cross-device archive/edit conflict | NOT TESTED | NOT TESTED | Version/tombstone prevents stale resurrection | NOT TESTED |

## UNIT-012 confirmed open purchase gap
Multi-line purchase is not implemented at the inspected source baseline. Record separate P0 tests for one header/multiple lines, one-line removal, in-context stock creation, conversion, atomic persistence, supplier payable and source-ledger reconciliation. Do not mark PASS from source declarations or builds.

## UNIT-013 — Customer Vehicle Edit / Archive / Restore (1 January 2027)

| Test | Automated evidence | Android / Windows physical evidence |
|---|---|---|
| Actual active/archive/normalized registration helpers | PASS — vehicle lifecycle regression in Installer #1712 | NOT TESTED |
| Edit stable ID, mandatory reason, before/after audit | PASS — source/helper and event assertions | NOT TESTED |
| Remove as soft archive; no hard delete | PASS — source regression and lifecycle audit assertions | NOT TESTED |
| Restore conflict and active plate uniqueness | PASS — source regression + disposable PostgreSQL #391 | NOT TESTED |
| Add/Edit/Archive/Restore requires online Owner cloud confirmation | PASS — source regression checks | NOT TESTED |
| Archive migration fail-closed backup/restore/staging/approval gate | PASS — disposable PostgreSQL #391 | BLOCKED — not deployed; production release evidence/approval not supplied |
| Active bill/booking/loyalty selectors exclude archive | PASS — source regression/validation | NOT TESTED |
| Stable vehicle ID loyalty; legacy no-ID plate fallback | PASS — focused release regression and vehicle regression | NOT TESTED |
| New vehicle and lost-ack retry operation identity | PASS — source regression | NOT TESTED |

Current inventory: 697 controls, all status columns remain NOT TESTED; 0 physically accepted. The above automated tests do not change the device/UAT status of individual controls. The inventory count includes dynamically rendered modal controls and hidden operation fields.

---

## UNIT-017 supplier payments and purchase lifecycle

| Scenario | Automated source / CI result | Android physical | Windows physical | Production data |
|---|---|---|---|---|
| Separate dated supplier receipt, integer paise, overpayment guard, idempotent retry | PASS — `pac-purchase-v2-ledger-regression.mjs`, full validation #53167542709 | NOT TESTED | NOT TESTED | NOT TESTED |
| Linked supplier payment correction/reversal; duplicate reversal guard | PASS — purchase correction + Unit017 ledger regressions, #53167542709 | NOT TESTED | NOT TESTED | NOT TESTED |
| Multi-line purchase edit, stable line IDs, stock compensation and repeat-edit anchor | PASS — Unit017 ledger/model regressions, #53167542709 | NOT TESTED | NOT TESTED | NOT TESTED |
| Cancellation/permanent-delete dependency guards, before-image, reason and tombstone | PASS — Unit017 regression, #53167542709 | NOT TESTED | NOT TESTED | NOT TESTED |
| Dated cash/online supplier outflows without credit voucher double-count | PASS — report regression, #53167542709 | NOT TESTED | NOT TESTED | NOT TESTED |

Inventory remains 751: Android 751 NOT TESTED; Windows 746 NOT TESTED + 5 Android-only N/A; zero physically accepted. Automated source tests do not establish real production financial transactions or device acceptance.

---

## UNIT-018 — later payments against an existing invoice

| Scenario | Automated result | Android physical | Windows physical | Production data |
|---|---|---|---|---|
| Saved ₹1,000 invoice + ₹400 cash + ₹300 UPI; due ₹300 | PASS — disposable PostgreSQL #53168661640 | NOT TESTED | NOT TESTED | NOT TESTED |
| Reverse ₹300; net paid ₹400/due ₹600; history preserved | PASS — disposable PostgreSQL #53168661640 | NOT TESTED | NOT TESTED | NOT TESTED |
| Same receipt/reversal retry; no duplicate row | PASS — disposable PostgreSQL #53168661640 | NOT TESTED | NOT TESTED | NOT TESTED |
| Exclude reversed ₹300 from active UPI/cash report | PASS — disposable PostgreSQL #53168661640 | NOT TESTED | NOT TESTED | NOT TESTED |
| Separate ₹1,000 invoice settled ₹400 cash + ₹600 bank | PASS — disposable PostgreSQL #53168661640 | NOT TESTED | NOT TESTED | NOT TESTED |

The existing saved-invoice Owner-only UI/RPC implementation was retained. Production data was not touched; automated disposable DB tests are not physical UAT.
