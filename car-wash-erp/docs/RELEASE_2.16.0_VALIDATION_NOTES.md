# Prime Auto Care / WashDesk 2.16.0 — Audit & Validation Notes

**Audit date:** 7 December 2026  
**Repository:** zaid404sec/zaid404sec  
**Branch:** fix/2.16.0-payroll-period-invoice-scan  
**Owner account verified:** primeautoconsult@gmail.com (owner role)  
**Supabase project:** existing primeautocare project; no schema or record writes made

## 1. Snapshot examined

The canonical owner snapshot in public.washdesk_sync was examined read-only. At audit time it contained:

| Collection | Records |
|---|---:|
| Staff | 3 |
| Attendance | 113 |
| Staff advances | 72 |
| Expenses | 116 |
| Invoices | 382 |
| Customer payments | 330 |
| Customers | 244 |
| Vehicles | 308 |

A second, older snapshot was present. It has different record counts and is not to be treated as a reason to replace, reset or merge the live owner snapshot destructively. The code's server merge function is row-id based; this branch does not alter either snapshot.

## 2. Payroll root causes

### October 2026

The canonical owner snapshot contained zero October 2026 attendance rows and zero October 2026 staff advances. The UI still allowed October selection. The reason was that the payroll calculation fetched staffAdvancesOutstanding(staffId) without a month-end cutoff, so an October view could subtract today's all-time open advances. This produced negative figures that resembled advance balances, even though no October payroll activity existed.

The branch sets the configured payroll go-live month to November 2026, prevents generated payroll before that month, and scopes the advance list to the selected month-end.

### November / December

The owner snapshot contains November advance issue totals of ₹14,680:

| Staff | November advances issued |
|---|---:|
| Ansu | ₹5,570 |
| Tushar | ₹6,080 |
| Lalo | ₹3,030 |
| **Total** | **₹14,680** |

December advance issue totals ₹3,930:

| Staff | December advances issued |
|---|---:|
| Ansu | ₹1,150 |
| Tushar | ₹1,800 |
| Lalo | ₹980 |
| **Total** | **₹3,930** |

Lalo's ₹980 December total comprises a ₹50 advance dated 2 December (recovered on 5 December) and a ₹930 advance dated 5 December that remained open. This explains the December dashboard arithmetic: ₹3,930 issued − ₹50 recovered = ₹3,880 outstanding.

Lalo's November settlement was recorded on 5 December against salary month November: ₹3,270 cash plus ₹3,080 advance adjustment. The advance detail rows show ₹3,030 adjustment against November-issued advances and ₹50 adjustment against the 2 December advance. That ₹50 is real, but it was allocated to the wrong salary month. The source transactions have not been edited. The updated calculation uses the advance rows eligible by November month-end to cap the November adjustment at ₹3,030.

### Payroll logic changed

- Month-end is derived from the actual calendar month, including February/leap-year handling.
- Only advances issued on or before the selected month-end enter that month's advance total.
- Where advance-level allocation detail exists, an aggregate salary adjustment cannot exceed the sum of allocations tied to advances issued by that month-end.
- Where old salary records have no allocation detail, their existing recorded adjustment is retained rather than inventing a breakdown.
- Proposed advance recovery is limited to the available salary balance.
- Salary payable cannot be negative. The residual employee advance is shown as a separate positive balance.
- A proposed offset is not written to the ledger until an authorised settlement is saved.
- Salary statements include salary payments by allocated salaryMonth, even if the actual payment date falls after the end of that month. The statement keeps the real payment date.
- The statement uses the effective period-eligible advance adjustment rather than blindly repeating a larger aggregate adjustment.

### Known payroll limitation

This is a targeted client-side correction using the existing JSON snapshot and transaction fields. The database's legacy payload is not normalized into a dedicated double-entry payroll ledger by this release. Historical salary revisions/effective dates, opening-balance import UI, employee acknowledgements and reversal-only advance correction workflows remain follow-up work. Do not backfill or rewrite live salary and advance rows without a reviewed migration and backup.

## 3. Handwritten reference and regression cases

The automated validator contains cases for:

1. ₹12,582 salary less ₹12,456 advances = ₹126 remaining.
2. ₹12,000 salary, 30-day month, 12 Present days = ₹4,800 earned; ₹6,720 advance gives ₹0 salary payout and ₹1,920 remaining recovery.
3. ₹14,000 salary, 30-day month, 10 Present + 2 Half Days = ₹5,133.33.
4. Five Present + one Half Day at ₹12,000/month = ₹2,200; ₹50 extra-work bonus remains separate.
5. Excess advances keep salary payout at ₹0 while showing the remaining recovery as a positive amount.
6. November payroll excludes advances first issued in December.
7. Lalo's November salary settlement uses ₹3,030 period-eligible advances and excludes the December ₹50 from November.
8. October 2026 returns no generated payroll because it predates the configured November go-live month.
9. February month length is calculated from the calendar.

## 4. Invoice-to-WhatsApp flow

Before this change, the bill-save routine saved the PDF and then navigated to a text-only wa.me URL. The PDF save helper handled its own errors and returned no success value, so WhatsApp could open even when the attachment save failed. It also required the user to attach the PDF separately.

The updated flow calls the existing shareInvoice method after the bill is saved. On Android, that method creates the invoice PDF and uses the native share sheet to share the file with a prepared message. The user chooses WhatsApp/WhatsApp Business, chooses the recipient and manually presses Send. There is no claim that WhatsApp sent or delivered the message automatically.

The communication settings/jobs/events tables were empty at audit time. Official WhatsApp Cloud sending, delivery webhooks and retry processing are therefore not described as configured or verified.

## 5. Number-plate scanning

The prior source had no camera capture flow, OCR dependency or scanner UI. This branch adds:

- Capacitor Camera 8.2.7 (takePhoto, rear camera).
- Capacitor ML Kit Text Recognition 8.2.2 using the Latin script.
- Indian standard registration and Bharat-series candidate parsing.
- Scan controls in billing, booking completion, invoice editing and Add Vehicle.
- Candidate confirmation before insertion. Insertion does not save a bill, booking or vehicle.
- Manual entry stays available on Windows and the website.

The image is passed locally to the ML Kit plugin via a local photo URI; no app-specific image upload is performed. Physical-device accuracy, lighting and camera-permission checks are not yet verified. The ML Kit text-recognition package supports Capacitor 8; the Latin recognition model increases APK size.

## 6. Existing modules retained

The current project already includes customers, vehicles, invoice/payment history, bookings, booking notifications/acknowledgements, staff attendance, staff advances, expenses, reports, stock/service consumables, Google review flows, local reminders, and shared Supabase synchronization. This branch does not replace them with duplicate modules.

Dedicated CRM pipeline stages, a general task manager, follow-up scheduler, full balanced cashbook/day closing, staff signature capture, salary effective-date history and automated WhatsApp Cloud API delivery are not completed by this change.

## 7. Production safety

- No Supabase SQL migration was applied.
- No customer, vehicle, invoice, payment, staff, attendance, advance or expense row was updated or deleted.
- No owner role, password, RLS policy, secret or API key was changed.
- No Vercel production deployment was triggered from this audit branch.
- Vercel runtime-error query returned no reported errors for the previous seven-day window; this is not a replacement for physical device or public route browser testing.
- Supabase advisors reported security/performance findings; they were not bulk-modified because the existing service-role/RLS architecture requires policy-by-policy review.

## 8. Remaining physical and release checks

- Run GitHub Actions and verify Android, Windows, backend and packaged-source jobs.
- Test plate recognition on the actual Infinix Note 60 Pro and a second Android device; verify camera permission, focus, glare, angled plates, OCR corrections and memory use.
- Test invoice sharing with WhatsApp and WhatsApp Business installed; verify recipient, invoice PDF attachment, payment text and that the user must tap Send.
- Test data sync from the Owner device and laptop after installing the build. Keep the previous APK installed until records are verified and a fresh backup is exported.
- Inspect the supplied startup/logo video on-device before changing native splash assets; that evidence was not attached in this turn.
