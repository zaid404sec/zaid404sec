# Purchase and Customer Collection Workflows — PR #129

## Multi-line purchase
One supplier/header and one voucher with N lines. Header: supplier, supplier invoice/reference, purchase date, due date/terms, account/mode and note. Line: stable ID, item/ledger ID, description snapshot, quantity, purchase unit, verified conversion factor, base quantity, unit cost, approved discount/tax and line total.

Draft supports Add, Remove This Line, Search, Create Item, quantity/unit/cost, reorder and preview. One Save posts one header, all child lines, stock receipts, supplier payable and initial payment atomically with idempotency. Any failure rolls back the whole operation and preserves the user's draft.

In-context creation of item/unit must preserve every current line and supplier field, return to the same row, bind the new stable ID and avoid double opening stock. Explicitly validate conversion (e.g. Box to Piece); no silent unit relabel.

Edit/cancel/delete are separate. Posted corrections use append-only compensating stock/value movements. Permanent Delete is Owner-only and only allowed when dependencies are absent or safely unwound under the audit policy. Later stock consumption or supplier receipt must never be cascade-deleted. Supplier payment correction preserves original as reversed and creates linked replacement.

Test fixture:
| Item | Qty | Unit | Cost | Total |
|---|---:|---|---:|---:|
| Shampoo | 2 | Bottle | ₹250 | ₹500 |
| Microfiber Cloth | 6 | Piece | ₹80 | ₹480 |
| Polish | 1 | Bottle | ₹450 | ₹450 |
| Air Freshener | 3 | Piece | ₹100 | ₹300 |
| Cleaning Brush | 2 | Piece | ₹120 | ₹240 |
| Detergent | 1 | Pack | ₹350 | ₹350 |
| **Total** | | | | **₹2,320** |

Expected: one purchase header, six lines and correct stock/supplier ledger updates.

## Later invoice payment
Open an existing invoice and record a separate linked receipt. Preserve original total, display initial payment, later receipts, reversals, net paid and outstanding. Capture amount/date/mode/reference/note. Require authenticated Owner, canonical RPC and idempotency; missing production RPC fails closed.

## Combined customer collection
Customer Profile → Collect Outstanding Payment Together:
1. Show all outstanding invoices and each current due.
2. Show combined due and receipt amount.
3. Preview deterministic FIFO allocation and remaining due per bill.
4. Allow validated manual allocation.
5. Save one receipt and invoice allocation rows atomically.
6. Refresh all related balances and cash/bank/report summaries.
7. Reverse allocation rows once while retaining original receipt history.

Example: ₹2,650 outstanding − ₹2,000 collected = ₹650. Allocation totals equal receipt amount except an explicitly supported unapplied advance. Never put previous debt into a new invoice grand total.

## Required regression
₹1,000 invoice → ₹400 later receipt leaves ₹600; another ₹600 settles. Reverse a ₹300 receipt and verify due increases by ₹300. Collect ₹2,000 from ₹2,650 across multiple bills and verify ₹650 remains. Test manual/FIFO allocations, retry, double click, overpayment, unauthorized user, missing RPC and source-ledger/report reconciliation.
