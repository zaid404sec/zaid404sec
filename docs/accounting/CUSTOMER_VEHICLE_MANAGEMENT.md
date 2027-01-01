# Customer Vehicle Management — PR #129 (New Owner Requirement)

## Verified source gap
At application source baseline `6e1e2aa6306264ca550c257df22816d3995c8acc`, customer profile displayed Add Vehicle and loyalty toggle, but no Edit/Remove actions. `addVehicleForm(cid)` only created a vehicle. The delegated click dispatcher had no vehicle edit/remove branches. Treat this as missing functionality, not a cosmetic fix.

## Customer Profile → Vehicles
Keep Add Vehicle. Each vehicle row must expose functional Edit and Remove actions; archived rows also expose Restore.

### Edit
- Editable fields: registration number, vehicle name/make/model, vehicle class/type, registration region/country and existing supported metadata.
- Keep the stable vehicle ID so invoices, bookings, service and loyalty history remain linked.
- Normalize the registration using the established helper.
- Reject duplicate active normalized registrations; exclude current vehicle ID from self-duplicate check.
- Capture actor/time/reason and before/after values for material edits.
- Do not rewrite historic invoice/booking snapshots.
- Validate customer ownership. Do not silently reassign across customers.

### Remove/archive
Remove means inactive/archive, not destructive database DELETE. Require reason: sold, ownership changed, wrong plate/name, duplicate, no longer serviced, other (with note). Confirm exact vehicle. Retain stable ID and all invoice/payment/booking/job/service/loyalty history. Set active/archive state, timestamp, actor and reason. Exclude archived vehicles from new bill, booking, loyalty and active quick selectors. Keep a separate historical/archived view.

### Restore
Owner-authorized restore only if no active duplicate registration exists. Preserve old links. Concurrent edits and older-device sync must not resurrect an archived record accidentally. Sync the state across authorized devices.

### Permanent delete
Separate from Remove. Owner-only, explicit second confirmation and mandatory reason. Permit only when server-side dependency inspection proves no invoices, payments, bookings, jobs, services, loyalty or audit/protected references, and retention rules permit. Otherwise block deletion, enumerate exact dependencies and recommend archive. Never cascade-delete history or financial records.

## Security and acceptance
Backend/RLS/RPC must enforce Owner rights. Tombstone/version semantics protect against stale-device resurrection. Verify:
1. plate edit/stable ID/audit;
2. model/type/region edit with unchanged historical snapshots;
3. duplicate rejection across customers;
4. self-exclusion on edit;
5. archive sold vehicle;
6. historical invoice/booking/report retention;
7. safe restore;
8. duplicate restore blocked;
9. reason/actor/time sync;
10. delete blocked by invoice reference with exact dependency list;
11. blocked by booking/payment/job;
12. unreferenced accidental record can be permanently deleted only if permitted by retention policy;
13. non-Owner server-side denial;
14. retry/concurrent edit/older device does not resurrect;
15. Android and Windows flows reconcile without changing invoice totals, collections or reports.
