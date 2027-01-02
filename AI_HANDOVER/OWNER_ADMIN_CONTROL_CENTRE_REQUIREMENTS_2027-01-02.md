# PRIME AUTO CARE — OWNER SUPER ADMIN CONTROL CENTRE REQUIREMENTS
Date: 2 January 2027
Repository: zaid404sec/zaid404sec · PR #129 · Branch: work/pac-complete-implementation-20261227
Version baseline: 2.22.23 · Business Android: com.washdesk.carwash.v53 · Admin Android: com.primeautocare.superadmin
Currency: INR (₹) · Timezone: Asia/Kolkata
Delivery: separate Admin Android APK + Windows x64 EXE, connected to existing Business app, Supabase workspace, public website and customer booking site.

## 1. Non-negotiable purpose
Build a separate, secure Owner-only Super Admin Control Centre inside the existing PRIME AUTO CARE project/PR #129. Do not create a replacement business product, disconnected demo, duplicate production database or new repository. Admin and the existing WashDesk Business app must read/write the same authorised workspace through the existing backend and approved APIs.

The Admin build targets now exist and CI can package them. This is not proof that all A-to-Z Admin features are complete. The current generated Admin variant has a control-centre landing page and links into existing modules; it must be expanded and every requested control physically/functionally tested.

## 2. One Super Admin identity and security
- Exactly one canonical Super Admin/Owner identity for the business workspace. Use the existing verified Owner identity and server-side workspace membership. Do not create competing local administrator accounts or grant Super Admin by email/device code alone.
- Keep staff, managers and other devices on their separately authorised roles.
- Email matching can be case-insensitive. Passwords remain case-sensitive secrets; never make a password case-insensitive or silently transform it.
- Never hardcode credentials in source, prompts, APK/EXE resources, repository files, logs, analytics or public environment variables. Provision and rotate credentials using the secure server-side auth/recovery process. Do not commit Owner email/password/OTP/recovery codes.
- Use secure sessions, refresh/revoke, rate limiting, audit logs and optional MFA where supported. Admin authority must be enforced server/database-side, not by hiding UI buttons.
- Sensitive actions (refunds, reversals, payroll, pricing publish, role/device changes, template publishing, website deployment and migrations) require server validation, explicit confirmation and an audit record.
- Every control must work or clearly say DISABLED / NOT CONNECTED / APPROVAL REQUIRED with a real reason. No decorative buttons/toggles or fake success states.

## 3. Business dashboard and complete analytics
Provide date filters (today, yesterday, this week, this month, previous month, custom period), comparison and drill-downs into the exact source records. Define each formula and date basis.

### Customer / CRM analysis
- New customers, returning customers and repeat-visit rate for day/week/month/custom range.
- Count customers with saved mobile, missing mobile and explicitly unknown mobile. Avoid duplicate counting after normalisation/merge.
- Leads by recorded source: booking site, main website enquiry, phone, walk-in, WhatsApp, Google Business Profile, referral, other/unknown.
- Customer profile: name, phone, consent, vehicle(s), booking/service/invoice/payment/dues history, notes, last visit, follow-up and audit.
- Lead-to-booking, booking-to-invoice and repeat customer metrics only from real source data.

### Vehicle analysis
- Two-wheelers, three-wheelers, cars, SUVs, commercial/taxi/fleet and configured other categories.
- Count, invoice value, collected amount, outstanding and service frequency by type.
- Unknown/unclassified categories remain separate; never guess.

### Booking analysis
- Requests received, pending, confirmed, rejected, cancelled, completed, no-show; source/service/date/slot; pending confirmations; availability/capacity.
- Owner/member decision permission stays separate from alert/acknowledgement permission. Internal business alerts must never go to customers.
- A customer request is not confirmed until an authorised member confirms it.

### Finance / operations analysis
- Invoiced sales, amount collected by payment date, outstanding due, refunds/reversals.
- Cash/UPI/bank totals, expenses, supplier purchases/payments, inventory/stock, low stock, supplier dues.
- Salary payable/paid, staff advances issued/recovered/reversed/outstanding.
- Distinguish sales, actual collections, stock cost, expenses, payroll and profit. Never label gross sales as profit.
- Gross/net profit only when all required cost inputs exist; otherwise mark incomplete/estimated and explain missing data.
- Popular services/packages, vehicle-wise revenue, customer frequency, date-based PDF/Excel and audit drill-downs.
- Every KPI must be calculated from records; no hardcoded sample figures.

## 4. Business management modules

### Customers, vehicles and CRM
- Search/add/edit/archive/restore customers and vehicles with stable IDs, duplicate/mobile checks and reason/audit trail.
- Customer timeline, consent-aware contact preferences, lead source, follow-up pipeline/tasks, notes, statements and service history.
- Do not rewrite old invoice/receipt snapshots when master data changes.

### Services, packages and pricing
- Create/edit/activate/deactivate/order services and packages; configure vehicle applicability, fixed-price vs quote-required status, price, duration, description, add-ons, availability and public booking visibility.
- Preview changes in Business billing and customer booking before publication.
- Preserve stable service IDs and historical invoice snapshots. Do not publish a quote-only service as fixed-price.

### Booking management
- Review booking details; accept/confirm/reject/cancel with reason and actor attribution.
- Manage hours, holidays, service duration, capacity, slot rules and booking horizon.
- Manage device alert access and decision permission separately. Do not let an acknowledgement on one device hide the same event from others.

### Invoices, payments and receipts
- Configure supported invoice prefix/numbering, business details, logo, footer, terms, signature, payment instructions and fields.
- Support invoice/tax invoice only when valid business tax configuration is supplied; estimate/quotation; full and partial/later payment receipt; customer outstanding statement; due reminder; supplier payment receipt; staff payslip/advance statement; daily/monthly report.
- Existing invoices/receipts remain immutable snapshots after a template change.
- Existing invoice accepts multiple later payments, with date/time, amount, mode, reference/UTR, received-by, receipt ID, allocation and audit.
- Customer-wide collection supports FIFO/manual allocations, idempotent retry, reversal/refund. Show one receipt header with full collection and invoice allocations.
- Do not claim payment success until server confirms. Do not duplicate a receipt/ledger row on retry.

### Purchases, stock and suppliers
- One multi-line purchase with item, quantity, unit, rate, discount/tax if configured, line total and grand total.
- Create inventory item inside purchase without losing purchase draft/supplier/date/lines/quantities.
- Supplier credit/unpaid/paid, due date, supplier payments/history/references/correction/reversal.
- Stock movement for purchase, usage, adjustment, return, cancellation/compensation and audit.
- Low-stock levels and reports. Never delete posted purchase/stock history; use guarded cancellation/reversal.

### Staff, attendance and payroll
- Staff records, shifts, salary rules, status, roles/device access.
- Present/Half/Absent/Unmarked attendance and approved exceptions.
- Pre-written templates for check-in, lunch-out, lunch-in, check-out. Auto-insert registered name, event, actual local date/time and shift.
- Select one/multiple staff; preview personalised recipient/message before WhatsApp hand-off.
- Distinguish Ready/Opened, Owner-confirmed Sent and provider-confirmed Delivery. Opening WhatsApp is not Sent.
- Separate earned salary, advance issuance, direct recovery, salary offset, salary paid and reversal/refund. No double deduction; no accidental negative carry into later positive month.
- Day/month register, staff statements, PDF/Excel reconciliation and audit.

### Expenses and accounting
- Expense categories, date, payee, mode/reference, attachment, creator and reason.
- Separate expense, purchase, supplier payment, customer receipt, payroll, advance and refund.
- Dated cash/bank books and reconciliation. Corrections use audited void/reversal/adjustment events.

## 5. Template and document studio
One central Owner-editable template manager with preview, duplicate, activate, deactivate and rollback for:
- Invoice/tax invoice when configured, estimate/quotation, full/partial receipt, customer outstanding statement, payment reminder, supplier purchase/payment receipt, payslip, advance/recovery statement, daily/monthly reports.
- Editable logo, business details, contacts, numbering, typography, brand colours, paper size, margins, columns/fields, signature, terms, payment instructions, footer and QR/payment link only where supported.
- Preview phone and desktop; PDF/print/share testing.
- New template affects future documents only. Historical invoices/receipts must not be rewritten.
- Never invent GSTIN, registration or tax details.

## 6. Website and booking site control
Admin connects to existing production website/booking backend:
- Owner-managed logo/brand assets, hero/service images, text, business hours, contact, address/map link, services/prices/packages, promotions and enquiry links.
- Booking fields, validations, slot capacity, hours, horizon and pending/confirmed messaging.
- SEO page titles/descriptions/canonical, robots, sitemap, Open Graph/social image, alt text and redirects where supported.
- Search Console verification file/DNS status and current sitemap/deployment status.
- Website publishing must preview phone/tablet/desktop, test links/forms/booking routes, display exact changes, require Owner confirmation, deploy preview first, verify then promote existing production project; record deployment ID/source SHA/previous alias/rollback.
- Do not claim a setting works if its backend route, environment secret or provider API is absent.

## 7. Google and external integrations
### Search Console
- HTML file method requires exact public URL and byte-exact HTTP 200; Domain property uses DNS TXT.
- Display verification, sitemap submission and clicks/impressions/CTR/position only when actually retrieved from authenticated Google data.
- Verification alone does not guarantee rankings, leads or customers.

### Google Business Profile / Reviews
- Use approved Google OAuth/API scope. Show actual connected/expired/pending state and verified profile.
- Fetch real reviews. Never manufacture review count/stars. Replies/publications require Owner approval and actual provider confirmation.
- API/OAuth access, approval and quotas must be disclosed.

### WhatsApp / Firebase / marketing
- Consent-aware WhatsApp templates and provider approval state.
- Firebase closed-app push requires matching app config and secure server sender credential; test real Android background/closed states.
- Meta/Instagram automations require approved API permission and consent. Drafted/queued/opened is not delivered.
- No customer bulk messages unless legally consented and explicitly approved.

## 8. Premium Admin UI/UX
- Premium luxury liquid-glass visual direction with 25–40 pre-listed theme presets (light/dark/high contrast/brand variants).
- Theme preview and publishing; owner-configurable supported logo, colours, typography, spacing, navigation density, icons, dashboard layout and document styles.
- Layout previews on Android phone, tablet, Windows laptop/desktop.
- Accessibility contrast, legible text, tap targets, reduced motion, keyboard navigation and print-safe invoices/reports.
- Never let a theme hide financial values, warnings, permissions or action controls.
- No 3D module unless Owner separately approves it.

## 9. Audit, data integrity and technical safety
- Append-only audit events for sign-in, session/device, permission, price, service, invoice template, booking decision, financial correction, refund, role, setting, website publish/deploy and rollback.
- Record actor, workspace, device, timestamp, before/after values, reason, correlation/idempotency ID and result. Never log secrets or unnecessary sensitive data.
- Use existing Supabase project/workspace, secure backend functions/RPCs, row-level security and server-side authorisation. Never expose service-role keys in clients or public env.
- Financial writes transactional, idempotent, append-only and stable-ID based.
- Backup + isolated restore + reversible staging migration before production DDL. No destructive/reset/production schema change, business-data edit or production promotion without explicit Owner approval.
- Do not force-push, delete posted financial rows or replace the existing PR/project.

## 10. Every Admin control must pass acceptance
For each menu, button, filter, toggle, form, export and setting record control ID, screen, action, backend operation, permission, validation, error/loading/success behaviour, audit, Android test, Windows test and connected-system propagation.
Statuses: PASS / FAIL / NOT TESTED / BLOCKED.
A screen render, source function, API stub or CI build is not proof of acceptance.

Required end-to-end demonstrations:
1. Admin changes a service price; Business billing and booking update; historical invoices retain old snapshot.
2. Admin publishes invoice template; future invoice uses it; historical PDF remains stable.
3. Admin changes booking hours/capacity; public booking slot availability updates.
4. Multi-line purchase saves once; stock/supplier balances update once.
5. Later invoice payment saves receipt; invoice due/customer outstanding/cash-bank reports reconcile.
6. Payment reversal preserves original transaction and audit.
7. Staff templates personalise two selected staff names/times and show correct WhatsApp hand-off status.
8. Website preview/publish changes live site only after Owner approval and can roll back.
9. Test Super Admin vs staff/manager/customer permission denial.

## 11. Delivery and current known status
Required deliverables: separate Admin APK and Admin Windows EXE built from the same tested source; Business APK and Business Windows EXE; full source/release ZIP; version/commit/workflow URLs/checksums; signer status; physical UAT and remaining blocker list.

### 2.22.23 update — 2 January 2027
- Current PR branch HEAD: `ef7895d92872b2fb70258af1a6b182ccb891b3af`; PR #129 remains OPEN / DRAFT / UNMERGED.
- CI workflow #1883 / run `53304840366` passed both Admin build targets and both Business build targets. Admin APK artifact `18468104717`; Admin Windows installer artifact `18467608998`.
- The Admin variant now has a real **UATX Test Centre** route. The screen is Owner-gated and the Run Checks control performs read-only checks of the app modules and customer-collection schema. Regression verifies the route, Owner restriction, action wiring and that it does not write financial/business records.
- **UATX application rollout remains PENDING**, as requested. The Admin option is available now; this does not mean the full UATX test product has been rolled out.
- The full A-to-Z Admin requirements remain PARTIAL / NOT ACCEPTED. The generated Admin build is still an Owner-only control-centre landing page with links into shared modules. Dedicated central template publishing, full theme management, complete website/SEO controls, all role/device controls, all external integration workflows and physical per-control acceptance are not complete.
- Admin APK is DEBUG-signed; Admin Windows EXE is unsigned. Physical Owner install/login/device acceptance remains pending.

### Earlier baseline — version 2.22.22
- The Admin APK/EXE build targets existed and passed an earlier CI workflow. This was not proof of full feature completion.
- At the earlier baseline, the Admin was a generated Owner-only app variant with a control-centre landing page and links into shared modules.
- Customer collection production migration was not applied pending backup, isolated restore, staging validation and Owner approval evidence.
- Physical Android/Windows acceptance remained pending.

