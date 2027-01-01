# Accounting Invariants — PRIME AUTO CARE PR #129

These invariants apply to every application client, backend function, dashboard, ledger, report and export. Currency is INR (₹).

## Monetary precision
- Use integer paise or the existing approved decimal-safe money helper.
- Round only at defined line/transaction boundaries; do not compound rounding errors.
- Reject non-finite or invalid negative amounts unless a separately approved credit/reversal model supports them.
- Never infer a price, tax, discount or receipt from display text.

## Invoice and receipt
- An issued invoice total is immutable except by explicit audited adjustment/credit/debit process.
- Net paid = valid posted receipts minus valid posted reversals/refunds.
- Outstanding = net invoice amount minus net paid; no negative invoice due without an explicit advance/credit workflow.
- Failed, pending and reversed receipts are not cash received.
- Count a receipt exactly once; never sum transaction header and allocation child rows together.
- Allocations are non-negative and cannot exceed current invoice due.
- Allocation totals equal the receipt amount unless a separately identified unapplied advance is supported.
- Idempotency prevents duplicate receipt after timeout/retry/double click.
- Reversal restores due exactly once and preserves original record, reason, actor/time and links.

## Customer account
- Customer outstanding = sum of current valid invoice balances plus separately supported credits/advances.
- Old debt is never added to new invoice grand total.
- Initial payment during New Bill applies only to that invoice.
- Combined customer collection is one receipt plus bill-wise allocations; deterministic FIFO default and Owner manual alternative.
- Cancelled history remains queryable; current outstanding excludes cancelled invoices unless an approved residual remains collectible.

## Purchase/inventory
- A multi-item purchase is one header plus N line records.
- Header total equals line totals plus approved adjustment/charges less approved discounts.
- Base stock quantity = purchase quantity × explicit conversion factor.
- Units must be dimensionally compatible; never infer conversion for unrelated units.
- Posted stock movements distinguish opening, receipt, use, transfer, adjustment and reversal.
- Quantity and valuation reconcile to movement ledger under the existing costing method.
- Supplier payable = purchase obligations less valid supplier receipts/credits/reversals.
- Supplier payment is counted once and corrected by reversal/reallocation plus linked replacement.
- Draft line removal is not voucher cancellation or deletion.
- Never hard-delete a purchase with protected downstream stock/payment/accounting dependencies.

## Staff/payroll/expenses
- Advance closing = opening + advances issued − cash/online recoveries − salary offsets ± valid corrections per approved sign convention.
- Advance is not counted simultaneously as normal expense and receivable.
- Salary earned, salary payment, cash recovery and advance remain separate classes.
- Existing payroll go-live, actual-calendar-day proration and attendance rules are authoritative.
- Voided expense remains in history but is excluded from active totals exactly once.
- Cash Out is a linked projection of canonical source records, not a second independent posting.

## Atomicity, security and reports
- Multi-record financial changes commit atomically or have an explicit recoverable pending state.
- Authorization is enforced by backend/RLS/RPC, not UI visibility.
- Owner-only destructive action must validate authenticated Owner at server side.
- Use idempotency IDs/unique constraints for retryable financial operations.
- Show success only after backend confirms and canonical state refreshes.
- Every correction/reversal stores actor, time, reason, source and original transaction ID.
- Dashboard, invoices, customer statement, purchase/supplier, inventory, expenses, payroll, cash/bank and PDF/Excel reconcile under identical date/time filters and as-of time.

---

## Supplier payment and purchase lifecycle — UNIT-017

- Supplier receipts are separate append-only transactions with stable IDs, integer-paise amounts, method/date/reference/note and idempotency key.
- Supplier outstanding is purchase liability less valid supplier receipts, corrected only by linked reversals/replacements; an undated legacy opening-paid amount is not a dated cash/bank outflow.
- Correct a posted supplier receipt with linked reversal plus replacement; never overwrite or erase the original. Require a reason and reject repeat reversal.
- Purchase line edit preserves stable purchase/line IDs and payment records. Reverse old stock movements and append corrected movements in the same Owner-authorized atomic operation; retry anchors prevent duplicate compensation.
- Cancellation, permanent deletion, line removal and reversal are distinct. Check payment, stock, invoice, expense, booking, transfer and later-movement dependencies before cancellation/deletion.
- Never hard-delete posted accounting history. Eligible never-paid/unreferenced mistakes require Owner authorization, before-image audit and durable sync tombstone.
- `stockTracked=false` items do not change stock quantity/value.
- Cash/online supplier outflows use actual receipt dates and payment methods, not the full credit purchase voucher; supplier ledger, inventory valuation and cash/bank reports reconcile to the same source records.
