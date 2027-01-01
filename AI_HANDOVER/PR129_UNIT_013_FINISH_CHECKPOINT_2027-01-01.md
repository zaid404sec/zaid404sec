# UNIT-013 FINISH CHECKPOINT — Customer Vehicle Edit / Archive / Restore

**Date:** 1 January 2027 (Asia/Kolkata)  
**Repository:** https://github.com/zaid404sec/zaid404sec  
**PR:** [#129](https://github.com/zaid404sec/zaid404sec/pull/129) — Open / Draft / Unmerged  
**Branch:** `work/pac-complete-implementation-20261227`  
**Base:** `work/prime-auto-care-2.22.3-release`  
**Application:** 2.22.20 · Android package `com.washdesk.carwash.v53`  
**Source SHA used by exact-head builds:** `2d26d636360b276368abb17901453a00fc7866cd`

## 1. Unit outcome

UNIT-013 source implementation, focused regression and disposable PostgreSQL migration tests are complete at the source SHA above. Do not interpret this as production activation or physical Owner UAT.

Implemented on the existing PR / branch:

- Customer Profile now displays active vehicles with Edit and Remove (archive) actions and a separate Archived Vehicle History with Restore actions.
- Edit preserves the original vehicle ID and customer link; registration, type, make/model and registration region can be corrected with a mandatory reason and before/after lifecycle event.
- Remove is a soft archive, not a hard delete. It requires a reason and explicit confirmation; stores archivedAt, archivedReason, Owner actor and lifecycle history. Invoice, payment, booking and service history references remain intact.
- Restore uses the same vehicle ID, requires explicit confirmation, and is rejected when another active vehicle owns the normalized registration.
- Add Vehicle has also been moved to the same online Owner-only canonical commit boundary. It uses a stable operation ID/time, appends a created lifecycle event, and does not claim success after a local-only save.
- Edit, archive, restore and create use an online authenticated Workspace Owner session and `WashDeskCloud.syncNow()`. An unconfirmed cloud acknowledgement restores the local snapshot, keeps the form and operation ID available for retry and explicitly describes an uncertain commit (the server may have committed before the acknowledgement was lost). No success message is shown until canonical acknowledgement.
- All new lifecycle controls are included in the functional inventory. Android/Windows/physical statuses remain NOT TESTED.
- Archived vehicles are removed from active New Bill selectors/search, booking completion matching, CRM/marketing active-vehicle projections and loyalty eligibility. Stale archived selections are rejected at bill save.
- New invoice loyalty calculations use stable vehicleId when present. Legacy invoices without vehicleId retain a normalized-registration fallback; this is an explicit compatibility fallback.
- Monotonic record update timestamps are preserved for lifecycle mutations.
- Permanent hard delete is intentionally not offered in this unit. The PR has no approved backend dependency/retention operation proving a safe hard delete of a vehicle referenced by historical business records.

## 2. Architecture recovered and guarded

- Canonical vehicle records are objects in `public.washdesk_sync.payload->'vehicles'`, keyed by stable ID. No normalized public `vehicles` table exists in the inspected production schema.
- Client business writes use `WashDeskCloud.syncNow(payload)` and the existing `washdesk_merge_sync(p_payload jsonb)` RPC.
- Production `washdesk_merge_sync` is SECURITY DEFINER with an empty search_path, checks authenticated Owner membership in `washdesk_workspace_members`, serializes the merge and calls `washdesk_assert_unique_customer_keys`.
- The original production uniqueness validator still checks every vehicle, including archived ones. It remains unchanged in production. A separate forward-only migration was added to the repository and tested only in disposable PostgreSQL; it changes duplicate plate validation to consider active vehicles only.
- Production schema was re-read after the work. The original validator remains unchanged, proving the new migration was not applied to production.
- A plate reused after a vehicle is archived creates a new stable vehicle record through the booking-completion path; new invoice loyalty is tied to stable vehicle IDs to avoid automatically transferring ID-linked visits to the new record.

## 3. Changed source/test files

- `.github/workflows/ai-marketing-automation-validation.yml` — a separate disposable `pac_vehicles` PostgreSQL database, fail-closed migration check, and active-registration/archive/restore/phone/security regression.
- `car-wash-erp/index.html` — lifecycle helpers and forms, Customer Profile controls/history, active selectors, Owner-only cloud commit/rollback, Add Vehicle canonical commit, archive guard and stable vehicle ID loyalty.
- `car-wash-erp/package.json` — includes the vehicle lifecycle regression in `npm run validate`.
- `car-wash-erp/scripts/pac-customer-vehicle-regression.mjs` — behavior/source regression using the actual app helper functions and vehicle lifecycle flows.
- `car-wash-erp/scripts/pac-release-regression.mjs` — updates the legacy same-customer loyalty assertion to the stable vehicle-ID matching rule.
- `car-wash-erp/supabase/migrations/20270101000100_pac_vehicle_archive_uniqueness.sql` — approval-gated additive SQL migration, NOT deployed to production.
- `car-wash-erp/scripts/pac-vehicle-archive-migration-test.sql` — disposable PostgreSQL 17 migration/authorization/uniqueness tests.
- `docs/functional-audit/button-inventory.csv` — refreshed to **697 controls**; the additional vehicle buttons/forms/inputs remain NOT TESTED.

## 4. Exact CI results on source SHA 2d26d636…

| Workflow | Run | Result |
|---|---:|---|
| Android + Windows installer + source/handover/full package | [#1712](https://github.com/zaid404sec/zaid404sec/actions/runs/53127410295) | PASS |
| Website + read-only booking checks | [#766](https://github.com/zaid404sec/zaid404sec/actions/runs/53127410241) | PASS |
| Local AI + disposable PostgreSQL CRM/payment/vehicle/worker checks | [#391](https://github.com/zaid404sec/zaid404sec/actions/runs/53127410230) | PASS |

The Android/Windows app-validation step explicitly passed:
- Customer outstanding / FIFO / manual allocation / idempotency / reversal regression.
- Actual vehicle active/archive selector helpers, stable-ID edit, Owner-only cloud commit boundary, archive/restore audit, no hard delete, active picker/loyalty/booking guards and gated PostgreSQL migration contract.
- Updated release loyalty regression and all other original validation cases.

Disposable PostgreSQL also passed:
- CRM Owner/RLS tests.
- Customer payment FIFO, idempotency, reversal and Owner RLS.
- Vehicle migration fails closed without release evidence.
- Vehicle migration passes synthetic, isolated evidence; archive/active plate reuse allowed; active duplicate and restore conflict rejected; customer phone uniqueness remains enforced; validator privileges and empty search_path verified.
- Local AI worker privilege-boundary tests.

These are automated source, build and isolated database tests; they are not physical Android/Windows acceptance.

## 5. Release artifacts verified for source SHA 2d26d636…

The APK and EXE were downloaded from run #1712. Both installer archives passed ZIP integrity checks. The Windows EXE was reassembled from its two CI parts and compared byte-for-byte with the full installer. The inner release manifest and SHA256SUMS matched the extracted binaries.

| Artifact | File size | SHA-256 |
|---|---:|---|
| Android APK `app-debug.apk` | 57,866,819 bytes | `6f0fc48528372388f96a253adb27f5f8492dc81510ea6bdd2c56dd719e7bef8f` |
| Windows x64 installer `Prime-Auto-Care-Setup-2.22.20-x64.exe` | 107,751,259 bytes | `e55e88caa2e7cbfe1480dd965988cb43cece9ad4cf3a683e9bc23dfca3907b35` |

Artifact ZIP hashes:
- APK ZIP `c24eb059700cb188e814d375ed9ed7b52e125da0be894a763e5ec0e0b9733c33`.
- Windows installer ZIP `32635cc5e93c9cc8531af5b6cd76c69a8416096a257bacc67cd7527d1b1d2e4d`.
- EXE part 1 ZIP `5ade88701986a55d736aa26cb202a358f6828a3cb36df05216d38b4d6a998c36`.
- EXE part 2 ZIP `68286b7a2eae725f3a3103c9113cae07dadb63dddd63dfca5b0f73cbac8f431d`.
- Project source ZIP `f74cb9e1e11d2dd702a8e6343248a3045614084326cd84505647b9013ba42aa3`.
- Complete handover ZIP `12306e30611295f2001aec0fc7c1a56a3807ce73dd2e20dc2e0bc8e4255a20c9`.
- Local AI setup ZIP `dfb2efc1cec145bb040e8c5aa96f272c6c40432a584ab982eccf43cb99d899a0`.
- Full release package ZIP `141134ff8961aea3ffaeba7a7c943d7ea938e9d01a59b4c30041f8f8363dda50`.

Signing status:
- Android release signing secrets are not configured; run #1712 built a **debug variant** and verified app ID `com.washdesk.carwash.v53`, version 2.22.20 and WhatsApp native plugin registration. Do not use this as an in-place update of an installed production build unless the signer certificate is independently confirmed compatible.
- Windows EXE is **unsigned**; CI logs say no code-signing certificate is configured.
- No Android/Windows physical installation or Owner UAT has been performed.

## 6. Production and Owner acceptance — still blocked/not tested

Read-only production recheck on 1 January 2027:
- `public.washdesk_assert_unique_customer_keys(jsonb)` still contains the original all-vehicle uniqueness logic; it does not yet ignore `archivedAt`.
- No migration was deployed and no production DDL/business record was changed.
- Customer payment table/RPCs remain absent: `washdesk_customer_payment_transactions`, `washdesk_collect_customer_payment`, `washdesk_reverse_customer_payment`.
- CRM tables remain absent: `marketing_leads`, `agent_activity_logs`, `pac_local_runner_pairs`.
- CRM/runner Edge Functions remain absent: `lead-capture`, `agent-webhook`, `local-runner-pair`.

The vehicle archive-registration migration is intentionally gated. Before any production application it still requires:
1. Complete verified Owner Cloud Backup including access/membership/idempotency/history, hash and row counts.
2. Isolated restore rehearsal.
3. Migration/RLS/security review.
4. Explicit Owner approval reference for this exact migration.
5. Controlled production rollout and canonical merge/restore acceptance.

Physical Owner/staff testing of edit, archive, restore, duplicate/restore-conflict, new invoice, booking, loyalty and cross-device sync remains NOT TESTED. The 697-control register remains all NOT TESTED; 0 physically accepted. Do not change those statuses based on CI.

## 7. Rollback and resume instructions

- Preserve all commits. Never reset or force-push.
- The exact UNIT-013 start checkpoint is `b6e06c1b13be0a075b7db86b245b5cb6f919d694`; it contains the verified pre-unit state and rollback boundary.
- The UNIT-013 implementation code/test SHA is `2d26d636360b276368abb17901453a00fc7866cd`.
- If a later follow-up regression requires reverting this unit, do not reset to its parent. Create a new reviewable revert commit for the specific UNIT-013 implementation commit(s), keeping the source, migration and tests together as a reviewed unit; do not revert or deploy the migration independently from its client/test compatibility plan.
- For a network/session interruption, fetch live PR #129 and branch HEAD, inspect latest Actions, read this checkpoint and the newest resume state, then continue from the last verified checkpoint.
- Artifacts were produced from source SHA `2d26d636360b276368abb17901453a00fc7866cd`; documentation-only checkpoint commits do not change their binary source.
- **Last completed unit:** UNIT-013 — Customer Vehicle Edit/Remove/Restore.
- **Next unit:** UNIT-014 — Backwards-compatible multi-line purchase data model.
- **Next action:** inspect `purchases` record shape, stock movement reconciliation, supplier-payment history, `washdesk_merge_sync` behavior, backup/restore coverage and every report/export consumer. Design the smallest backwards-compatible parent/line representation with stable child IDs. Add disposable migration/merge tests before changing the purchase UI. Existing one-item purchases must remain readable/editable. Keep the six-item ₹2,320 test fixture for UNIT-015.
- **Push state:** source and documentation checkpoint commits are pushed to the existing PR branch; confirm live HEAD before the next write.

