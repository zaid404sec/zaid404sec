# WashDesk 2.20.8 release status

**Status:** corrective release candidate; awaiting CI on this branch and physical device acceptance.

## Baseline verified
- Base commit: `645408b005ebfe072a12d15ca906a1d651f363aa`.
- 2.20.7 is on main; its workflow #625 passed Android, Windows, backend and packaging jobs.
- 2.20.7 CI verified the generated Android APK DEX contains `MainActivity.onCreate`, `registerPlugin` and `WhatsAppBusinessPlugin`.
- 2.20.6 root cause was a missing runtime registration call in the compiled MainActivity, despite the plugin class being packaged.

## 2.20.8 patch scope
- Isolate invoice local save errors from the WhatsApp PDF hand-off.
- Attempt browser Blob download when native invoice PDF saving fails.
- Permit Customer > Download outstanding PDF without a customer phone number.
- Keep Customer > Share outstanding PDF on WhatsApp gated by a valid phone number.
- Add regression assertions for these flows.
- Keep the seven-day CRM interval and tomorrow suggestion unchanged.
- Bump app version to 2.20.8, Android package ID to `com.washdesk.carwash.v47`, PWA cache to v49 so older installed versions remain available during acceptance.

## Acceptance still pending
- PR validation / CI for this candidate.
- Physical Android test on the actual Owner handset: invoice save, invoice PDF+WhatsApp, outstanding save without a phone, outstanding PDF+WhatsApp, customer number edit, and CRM reminder.
- WhatsApp's `jid` parameter is undocumented; exact customer recipient selection cannot be guaranteed by code alone. Owner must inspect the chat and press Send.
- Windows physical acceptance remains separate.

## Data safety
No Supabase reset, Owner credential reset, destructive migration or customer/invoice/payment/payroll data rewrite is part of this source patch. v47 uses a separate local app sandbox; keep v46/v45 installed and verify cloud data plus a backup before retiring older apps.
