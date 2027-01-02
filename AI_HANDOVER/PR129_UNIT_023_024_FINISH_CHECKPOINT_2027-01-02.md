# PRIME AUTO CARE — PR #129 Checkpoint

**Checkpoint date:** 2027-01-02 (Asia/Kolkata)  
**Units:** UNIT-023 — Dashboard date-aware totals and drill-downs; UNIT-024 — Daily/monthly payroll and operating-expense reporting separation  
**Repository:** `zaid404sec/zaid404sec`  
**PR:** #129 (Open · Draft · Unmerged)  
**Branch:** `work/pac-complete-implementation-20261227`  
**Source checkpoint commit:** `c555cbf4c7d2fe4603475d31f04bacdd5e103727`  
**App version:** `2.22.21`  
**Android package:** `com.washdesk.carwash.v53`

## 1. Root causes addressed

1. The dashboard's salary-payable and staff-advance cards were using current-date calculations even when the Owner selected another business date. The cards now pass the selected date into payroll accrual, salary settlement, advance offset and outstanding calculations.
2. The selected-date operating-expense card had no exact-date details view. Payroll and advance cards sent the user to the general Staff page rather than a date-bounded detail list. Vehicle mix did not have a source-invoice drill-down. These now have explicit, date-bound detail handlers.
3. The daily business report included `Salary` expense rows in the operating-expense collection and then also summed them as staff payments. This double-classified payroll.
4. The monthly Excel report had the same classification problem: salary rows were included in the general business Expenses sheet and the daily Expenses column while also being reported as salary expense.

## 2. Source changes

- `car-wash-erp/index.html`
  - Date-aware `staffSalaryPaid`, `staffPayrollBreakdown`, `staffSalaryDue` and salary advance-offset calculations.
  - Dashboard staff payroll and outstanding advances use the selected business date.
  - Real drill-downs for selected-date expenses, staff salary payable, open staff advances and date-specific vehicle mix.
  - Daily report separates `salaryRows` from operating `businessRows`; cash and online payroll outflow is counted exactly once.
  - Daily and monthly Excel source rows keep payroll separate from operating expenses.
  - Daily PDF includes distinct staff-salary rows; duplicate monthly staff advance salary-offset section removed.
- `car-wash-erp/src/report-export.js`
  - Daily and monthly Excel exporters accept `salaryPayments` and write a dedicated `Staff Salary Payments` sheet.
  - Daily summary includes distinct cash/online staff-payment totals.
- Regression / audit:
  - `car-wash-erp/scripts/pac-dashboard-drilldown-regression.mjs`
  - `car-wash-erp/scripts/pac-report-export-regression.mjs`
  - `car-wash-erp/scripts/pac-staff-advance-recovery-regression.mjs`
  - `car-wash-erp/scripts/validate-app.mjs`
  - `docs/functional-audit/button-inventory.csv` contains the specific dashboard vehicle-mix and advance-history controls.

## 3. Tests and evidence

| Test / environment | Result | Evidence / limitation |
|---|---|---|
| Android CI app syntax and business-calculation validation | **PASS** | Installer workflow run [#1848](https://github.com/zaid404sec/zaid404sec/actions/runs/53283613710), Android job `165011751251`, step 10 completed successfully on source commit `c555cbf4...`. |
| Dashboard date/drill-down regression | **PASS** | Included in the same Android source-validation step. Synthetic checks cover Jan 2 vs Jan 4 payroll settlements and advance offsets. |
| Staff-advance recovery / reversal regression | **PASS** | Included in the same Android source-validation step; separate reversal/refund events and historical date boundaries passed. |
| Daily/monthly report export regression | **PASS** | Included in the same Android source-validation step; salary rows are separated from operating expenses and a separate salary worksheet is checked. |
| Local AI / PostgreSQL migration validation | **PASS** | Workflow run [#572](https://github.com/zaid404sec/zaid404sec/actions/runs/53283613677), both jobs completed successfully. |
| Public website / booking smoke checks | **PASS** | Workflow run [#902](https://github.com/zaid404sec/zaid404sec/actions/runs/53283613732), public booking smoke test passed. |
| Android APK build | **IN PROGRESS at checkpoint** | Job `165011751251`; source validation passed, actual Gradle APK build and artifact upload were not yet complete. |
| Windows x64 installer build | **IN PROGRESS at checkpoint** | Job `165011751019`; dependency installation / installer build not yet complete. |
| Physical Android acceptance | **NOT TESTED** | No real-device interaction proof in this checkpoint. |
| Physical Windows acceptance | **NOT TESTED** | No physical Windows UAT proof in this checkpoint. |
| Production deployment / migration | **NOT APPLIED** | No production database or Vercel changes made. |

## 4. Dashboard reconciliation — read-only production snapshot

Canonical Owner snapshot timestamp: **2027-01-02 09:54:23 UTC**. Record counts: 801 invoices, 726 payments, 250 expense rows and 165 staff advance records.

For business date **2027-01-02**, the source-record reconciliation returned:

- Active invoices today: **11**; vehicle mix: **Commercial 2, Two-wheeler 5, Four-wheeler 4, Other 0**.
- Sales today: **₹2,200**.
- Open invoices as of date: **56**; customers with outstanding: **26**; outstanding total: **₹26,370**.
- Unpaid invoices created on the selected date: **1**, balance **₹250**.
- January sales through Jan 2: **₹7,040 across 32 invoices**.
- Operating expenses in January through Jan 2: **₹70 across 1 entry**; Jan 2 expenses: **₹0 across 0 entries**.
- Salary payable: **₹2,838.71**.
- Staff advances outstanding: **₹41,450**.
- Active bookings today / awaiting confirmation / confirmed: **0 / 0 / 0**.

These are source-derived figures, not hardcoded dashboard values. They differ from the older screenshot totals (₹26,120 / 55 invoices / 25 customers; ₹5,490 / 25 January invoices; unpaid today ₹0; 4 vehicle invoices). The snapshot is newer than those screenshot observations. The invoice/payment detail list is the source of truth for follow-up review.

## 5. Customer collection migration / production gate

The migration `car-wash-erp/supabase/migrations/20261227000200_customer_level_outstanding_collections.sql` is committed and the isolated synthetic PostgreSQL migration suite passes. The migration supports a verified authenticated Owner whose auth UUID differs from the legacy canonical sync-row UUID, while retaining Owner-only server authorization, canonical-row locking, idempotency, FIFO/manual allocation and reversal history.

The linked production database still reports all three as absent:
- `washdesk_collect_customer_payment(...)`
- `washdesk_reverse_customer_payment(...)`
- `washdesk_customer_payment_transactions`

**Migration status:** CI isolated synthetic PostgreSQL tested; remote staging Supabase exercise **NOT TESTED**; production **NOT APPLIED**. The migration's hard gate still requires a verified Owner cloud-backup SHA-256, isolated restore proof, isolated staging validation SHA-256 and an explicit Owner approval reference. Do not bypass it or execute production DDL until all evidence and approval are present.

## 6. Known remaining blockers

- Confirm completion of run #1848 and retrieve APK/EXE artifacts built from the exact tested source commit. Signing fingerprints, installer signature and SHA-256 are still pending artifact inspection.
- Physical Android and Windows UAT is still pending.
- Actual customer collection from the delivered app is not proven because production RPC/table installation is still blocked pending backup/restore and Owner approval.
- Invoice later-payment and receipt flows still need synthetic end-to-end and real app acceptance on the resulting build.
- Attendance WhatsApp template selection/preview/status still needs physical Android/Windows acceptance.
- The separate Admin Control Centre (Super Admin permissions, Android APK and Windows EXE with real shared-backend controls) remains a tracked P2 deliverable; it is not complete and must not be silently dropped.

## 7. Rollback instructions

Do not reset the branch, force-push or revert unrelated concurrent commits.

For a scoped rollback of the dashboard date-aware calculation/drill-down source, review and revert these source commits in reverse chronological order:
- `8aa78a3871409963a3cb76e405bb1f2116152a2f`
- `d72208026fa3ef3d8b01c37dcafc20ced97de6f0`

For a scoped rollback of the salary/operating-expense report separation, review and revert these source commits in reverse chronological order:
- `4b7e190baf9d9d1e7c67101a6a6c2f432fbce97f`
- `c79464199dc4fee06f79f1a06cef9fc8bdac62f6`
- `ac211be73183b0668bd05ce7ddfe44780eb9b535`
- `c309dbceafeb1751f4a1bf52b7c87e5ba352169a`
- `bf9f7a819a5b45f09fbf73f34c1a82af19d3d233`

Before reverting, fetch the live PR head, confirm none of these changes have been amended by concurrent work, and use normal `git revert` commits on the same branch. Preserve the regression tests or revert their corresponding test-only changes as a separately reviewed operation.

## 8. Next unit

**UNIT-025 — Invoice later/partial payments and receipt acceptance:** run synthetic invoice → multiple later payments → duplicate retry → reversal → due reconciliation; then verify receipt history and report totals in the built Android and Windows apps. Continue to keep the customer-collection production migration gated. Next, complete staff attendance WhatsApp personalization/preview/handoff acceptance, then continue the remaining P0/P1 work. Keep P2 Admin Control Centre in the implementation register.
