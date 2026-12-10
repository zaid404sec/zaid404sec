# WashDesk 2.20.9 release status

**Status:** customer-outstanding corrective release candidate. CI and Owner handset acceptance are pending.

## Source baseline
- Base main commit: `1c478ba94dd852f8fd361c44cf9158096d08ba62` (2.20.8).
- Branch: `fix/2.20.9-customer-outstanding-recovery`.
- App version: `2.20.9`.
- Android package ID: `com.washdesk.carwash.v48`.
- Browser PWA cache: `v50`.

## Changes
- Customer outstanding statement builder extracted into a common dedicated function.
- Separate download and WhatsApp share handlers, both wired from the customer profile buttons.
- Download remains available even when the customer's mobile number is empty.
- Android Downloads failure opens a native file-share recovery path.
- Native WhatsApp direct recipient intent now has a FileSharer Android share-sheet fallback that retains the PDF caption. UI explicitly reports when recipient selection may be required.
- Bill-wise statement and polite thank-you/payment follow-up remain in the PDF and WhatsApp caption.
- Invoice PDF behavior, WhatsApp plugin registration, OCR and seven-day CRM reminder are preserved from the base.

## Safety
No Supabase reset, business-data migration, customer/invoice/payment rewrite, Owner password reset or destructive DB operation is included. v48 is a separate debug-signed Android package; keep v47/v46 installed, verify same Owner cloud workspace and backup before retiring old versions.

## Pending
- Run PR CI: source validation, Android assemble + DEX plugin check, Windows EXE, backend check, source/handover/full release package.
- Owner handset test: download statement with and without customer mobile; direct WhatsApp share; fallback share sheet; multi-bill totals; fully paid customer.
- WhatsApp JID routing is undocumented; exact recipient selection cannot be certified from CI. Owner must verify the actual chat and press Send.

See `car-wash-erp/docs/Prime-Auto-Care-2.20.9-OUTSTANDING-RECOVERY.txt` for the detailed acceptance procedure.
