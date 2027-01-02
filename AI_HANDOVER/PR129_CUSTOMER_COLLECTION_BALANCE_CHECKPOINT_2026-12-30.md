# Customer Collections, FIFO Allocation & Invoice Balance — PR #129 checkpoint

**Checkpoint date:** 30 December 2026 (Asia/Kolkata)  
**Repository:** https://github.com/zaid404sec/zaid404sec  
**PR:** https://github.com/zaid404sec/zaid404sec/pull/129 — Open / Draft / Unmerged  
**Branch:** `work/pac-complete-implementation-20261227`  
**Base:** `work/prime-auto-care-2.22.3-release`  
**App version:** 2.22.20  
**Android package:** `com.washdesk.carwash.v53`  
**Source commit tested by CI:** `6e1e2aa6306264ca550c257df22816d3995c8acc`  
**Workflow:** installer #1684; Website #738; Local AI/PostgreSQL #350

## Owner requirement implemented in this source slice

1. Customer search by name/mobile/vehicle now displays combined Total collections and Outstanding for that customer.
2. Customer list (mobile and desktop) displays Total collections separately from Billed and Outstanding.
3. Customer profile and payment history display the combined customer account across linked vehicles and invoices: Total collections received, current outstanding on active invoices, and count of open invoices.
4. Customer-level collection preview shows invoice-wise previous due, amount allocated now, and remaining amount on each invoice. Automatic allocation is FIFO by invoice date, then createdAt, then stable ID. Manual allocation remains available and is previewed per invoice; it cannot be negative, exceed an invoice's due, or fail to add up exactly to the received amount. Server RPC remains final authority.
5. Example explicitly covered: if the oldest invoice has ₹500 due and the Owner receives ₹250, ₹250 is allocated to that oldest bill and that same bill remains at ₹250. A later/newer invoice remains untouched while an older balance exists.
6. New Bill summary displays previous outstanding, today's new invoice total, amount received on the new invoice, today's new invoice due, and projected combined customer outstanding.
7. When saving a new invoice, its issue-time account snapshot stores previous customer outstanding, that invoice's own due after its own initial payment, and projected total outstanding. The saved HTML invoice, recovery/fallback invoice, PDF and TXT representations show the snapshot.
8. Previous debt is not added to the new invoice's grandTotal. The initial payment entered while creating a new bill applies only to that new bill. Recovery of old debt is a separate Customer Profile → Collect Outstanding Payment action.
9. Customer collection totals are derived from the posted invoice allocation/payment rows once, not double-counted with customer-payment transaction headers. Reversed/voided receipts are excluded from collections. Cancelled invoice receipts remain visible in historical collections, while cancelled invoices are not included in current outstanding.

## Implementation files / commits

- `car-wash-erp/index.html`: customer lookup/list/profile totals, FIFO/manual per-invoice preview, New Bill projected account balance, invoice issue-time account snapshot and customer-facing invoice/PDF/TXT display.
- `car-wash-erp/scripts/pac-customer-payment-regression.mjs`: regression assertions for customer combined collections, actual app FIFO helper execution, ₹500 → ₹250 behavior, invoice snapshot arithmetic, walk-in behavior and unchanged invoice-grand-total rule.
- Initial UI source commit: `5d6ce9a935a02ca18d997dc23ae5bacfeaaaebb8`.
- Regression suite updates: `0bb837fd5605c0208447a78c7f9e066bde5b5204`, `eadb406953a1cb39c8ba42ab7ae1c4cf545eb848`, `0df5afdaf4b05a058180ff8062df6f96ede1adf6`, `6e1e2aa6306264ca550c257df22816d3995c8acc`.
- Renderer isolation fix: `23b500e780ec73420f27360e680d68cc29bf64b8`.
- Latest source/test commit used for builds: `6e1e2aa6306264ca550c257df22816d3995c8acc`.

## CI evidence on the exact source commit

| Workflow | Run | Result |
|---|---:|---|
| Android + Windows installer and full packaging | [#1684](https://github.com/zaid404sec/zaid404sec/actions/runs/52802095183) | PASS — Android APK, Windows EXE, Edge Function type-check and source/handover/full release package jobs all passed |
| Public website / 3D / read-only booking smoke test | [#738](https://github.com/zaid404sec/zaid404sec/actions/runs/52802095275) | PASS |
| Local AI package + disposable PostgreSQL CRM/payment/RLS/worker DB validation | [#350](https://github.com/zaid404sec/zaid404sec/actions/runs/52802095200) | PASS |

The new payment regression suite passed in the installer application-validation stage. Disposable PostgreSQL validated CRM Owner/RLS behavior, customer payment FIFO/idempotency/reversal, and local agent-worker privilege isolation. These are automated source and isolated-database tests, not live production acceptance or device UAT.

## Tested artifacts — source commit 6e1e2aa6306264ca550c257df22816d3995c8acc

- Android candidate: `Prime-Auto-Care-2.22.20.apk`; 57,861,567 bytes; SHA-256 `300c4cbe0f09017216101e6140f16def52a2ca47313e3ba073a1834f44b7ef83`.
- Windows installer: `Prime-Auto-Care-Setup-2.22.20-x64.exe`; 107,749,647 bytes; SHA-256 `f65a700200743462321a42855cf7ca86d636a745157daaf2f0747e41cb510f03`.
- EXE was split into two CI artifacts and reassembled. Reassembled file matched the full installer byte-for-byte; its SHA-256 is identical.
- Android artifact ZIP SHA-256: `c88e29ae032c05c4fc37ccbb2f288ab500731a9bdf77282918c6a9de0f47fb74`.
- Windows installer artifact ZIP SHA-256: `4ee7f12d6ea183a23a7c5a8d43465b52b5f9a80371be5a1d02eb3068fa998d7a`.
- Source artifact ZIP SHA-256: `5eea8c57d1ab7f4d8d2071b0b02f9a59bf32f3dac0107ca82f267e39f547a9c6`.
- Complete handover artifact ZIP SHA-256: `beb4e06a1ff3a843f203495c8de56e3fea9cad3c13087201a46731e01e0e8296`.
- Local AI setup artifact ZIP SHA-256: `d8cbfc259409394c8f2b8b801337542cc8886d0b18612670aad4be7ba466aa63`.
- Full release-package artifact ZIP SHA-256: `5153059e3724ba99b2b472313e0b1b63c3d8fce6bfa23e06381e93b61b42b0fd`.
- The inner release manifest and SHA256SUMS file were checked against the APK and EXE. The APK and Windows installer ZIPs passed archive integrity checks.

## Still BLOCKED / not claimed complete

### Production bill collection remains blocked

A read-only recheck of production Supabase project `jkjudmkqaebrgllemris` on 30 December 2026 confirms:
- `public.washdesk_customer_payment_transactions` is absent.
- `public.washdesk_collect_customer_payment` is absent.
- `public.washdesk_reverse_customer_payment` is absent.
- The read-only `pg_proc` query returned no signatures for either RPC.

The app therefore cannot record a customer-level collection in production until the Owner-approved migration and RPCs are installed. The UI must continue to fail closed and must not fabricate a local receipt or display success when the server did not confirm. This source change does not install production database objects.

Production application remains blocked pending all of:
1. Complete verified Owner Cloud Backup including omitted membership/idempotency/access tables, with hash and counts.
2. Isolated restore rehearsal against the authorised separate test environment.
3. Migration/RLS/security review.
4. Explicit Owner approval reference for this exact migration/access model.
5. Only then, controlled production migration/function rollout and synthetic receipt/partial-allocation/reversal/refresh acceptance.

No production SQL, migration, edge-function deploy, payment, CRM lead, outbound message, Vercel production promotion or business-data write was performed.

### Signing / install / Owner acceptance

- Android APK is **debug variant**, because original production Android keystore secrets are not configured. CI confirms package/version; original signing-key update compatibility has not been proven. Do not install over the existing production app, uninstall it, or clear application data.
- Windows EXE is **unsigned**; no Authenticode publisher certificate was configured. Publisher identity is not verified.
- No physical Android/Windows Owner device test or full customer→booking→job→invoice→collection/reversal UAT was performed.
- The 667-control button inventory remains a source/static inventory, not proof of 667 physically working controls. Owner/staff UAT remains pending.
- No live customer collection operation was tested because the production RPCs are absent.
- The build output is a development candidate, not a signed production release.

## Exact next actions

1. Securely configure the Owner's original Android signing key and Windows Authenticode publisher certificate as private GitHub Actions secrets. Never paste the key/certificate/password in chat.
2. Complete the verified complete backup, isolated restore, security review and explicit approval. Do not bypass the SQL release gate.
3. After approval only, install the payment migration/RPCs and test a controlled synthetic customer: old invoice ₹500 due → collection ₹250 → old invoice due ₹250; then a second collection to settle it; confirm receipt history, idempotent retry, reversal and canonical balance refresh on Android and Windows.
4. Perform Owner/staff physical UAT for the customer search totals, customer profile/collection screen, New Bill preview, invoice HTML/PDF/TXT account snapshot, multi-invoice FIFO and manual allocation.
5. Keep PR #129 Draft/unmerged until all production and acceptance gates are satisfied. Never claim production payment is active before the live RPC is present and the controlled test passes.

## Resume rule

Continue on PR #129 and branch `work/pac-complete-implementation-20261227`. Read this checkpoint and the Owner's Sections 20–22. The code-tested checkpoint is `6e1e2aa6306264ca550c257df22816d3995c8acc`. Do not restart, create another repository/app, force-push, reset, change production, or mark Owner UAT complete based on CI alone.
