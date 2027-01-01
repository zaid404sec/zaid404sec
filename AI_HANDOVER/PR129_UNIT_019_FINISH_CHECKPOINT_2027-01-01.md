# UNIT-019 FINISH CHECKPOINT — COMBINED CUSTOMER OUTSTANDING — 1 JANUARY 2027

## Source checkpoint
- PR #129: Open / Draft / Unmerged.
- Branch: `work/pac-complete-implementation-20261227`
- Source/test commit: `8805958232920cbce1d4b9d0c948b873016d1435`
- Start anchor: `4b0a15...` (see preceding UNIT-019 start checkpoint).
- Existing canonical collection UI and RPC retained; additive SQL acceptance only.

## Implementation and evidence
- Exact combined due ₹2,650 across ₹1,000 / ₹1,000 / ₹650 invoices.
- FIFO one ₹2,000 Cash receipt creates one header, two oldest-invoice allocations ₹1,000 + ₹1,000, leaves ₹650 on third invoice; same payment/idempotency retry creates no duplicate header, event or children.
- Manual one ₹2,000 Bank Transfer receipt allocated ₹1,000 / ₹650 / ₹350; per-invoice due ₹0 / ₹350 / ₹300; combined due ₹650.
- Verifies allocation_details, canonical payment child rows, customer due, dated Cash and Bank totals, invalid duplicate invoice / foreign invoice / mismatched sum / overpayment atomic rollback.
- Push Local AI/PostgreSQL run #53169710910 PASS; PR Local AI/PostgreSQL run #53169715214 PASS; public website/live booking read-only run #53169715210 PASS.
- Installer run #53169715227 SUCCESS on the exact PR head.

## Build evidence from installer run #53169715227
- Manifest PR head: `8805958232920cbce1d4b9d0c948b873016d1435`; workflow checkout merge SHA `2fad6313063867dc9fff994c04ba91b96b70b938`.
- APK: `Prime-Auto-Care-2.22.20.apk`, 57,885,235 bytes, SHA-256 `1d3324439a1cfc83321686f8a894e017d9107d9e66ec4208fe51b23ccbd013f6`, package `com.washdesk.carwash.v53`, debug signing variant.
- Windows: `Prime-Auto-Care-Setup-2.22.20-x64.exe`, 107,759,364 bytes, SHA-256 `d10bd548c839e85e94b0194def43e4f363bb7a1d9dc6247a7d19fa31bba0283a`, Electron Builder NSIS x64 target. Unsigned: no Authenticode certificate supplied.
- Full release package SHA-256 (outer artifact ZIP): `c268cf6db3370569529cd16b96116b90eb8eef97116199f8b801a40858f5ea16`.
- Source artifact SHA-256: `4bdcb823419851c2c9de677cce822f6c28f3a08e2a296e042bcb35f4ef1f5cca`.
- Handover artifact SHA-256: `d88ff4a0359664866093ea1fd1b4134c9f9827a0b6eb0592c9e30db4abbef311`.
- Internal release manifest and SHA256SUMS checked; inner APK/EXE checksums match manifest and sums.

## Limits
- Build files are development/debug packages, not production Android-key or Authenticode signed. Physical installations and Owner UAT remain NOT TESTED.
- Public website/booking only read-only smoke checks; no new production deployment and no synthetic write booking.
- No production migration, production customer data write, real payment, messages or merge.
- Platform functional register remains 751 Android NOT TESTED; 746 Windows NOT TESTED + 5 platform-only N/A; zero physically accepted.

## Next
UNIT-020 — in-context + Create Service inside New Bill; preserve customer/vehicle/existing lines, Owner price approval, applicability/duplicate/rollback tests, stable ID and immutable invoice snapshots.
