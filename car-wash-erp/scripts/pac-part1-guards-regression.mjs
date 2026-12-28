import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const app = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const forward = await readFile(new URL('../supabase/migrations/20261227000100_pac_owner_service_display_names.sql', import.meta.url), 'utf8');
const rollback = await readFile(new URL('../supabase/migrations/20261227000100_pac_owner_service_display_names.rollback.sql', import.meta.url), 'utf8');
const phoneGuard = await readFile(new URL('../supabase/migrations/20261216124500_global_phone_normalization.sql', import.meta.url), 'utf8');
const syncMerge = await readFile(new URL('../supabase/migrations/20261118050000_add_message_recipients_sync_merge.sql', import.meta.url), 'utf8');

const extractMap = (source, expression) => {
  const body = source.match(expression)?.[1] || '';
  return new Map([...body.matchAll(/^\('([^']+)','[^']*','([^']*)'\),?$/gm)].map(match => [match[1], match[2]]));
};
const forwardMap = extractMap(forward, /insert into pac_service_display_name_map\(service_id,old_name,new_name\) values([\s\S]*?);/i);
const rollbackMap = extractMap(rollback, /insert into pac_service_display_name_rollback\(service_id,old_name,new_name\) values([\s\S]*?);/i);
assert.equal(forwardMap.size, 25, 'forward migration renames exactly 25 stable service IDs');
assert.equal(rollbackMap.size, 25, 'rollback migration preserves exactly the same 25 stable service IDs');
assert.deepEqual([...rollbackMap.entries()].sort(), [...forwardMap.entries()].sort(), 'rollback expected names match every forward display name byte-for-byte');
assert.equal(rollbackMap.get('mh96zox228d8'), 'Floor Mat Supply – Tray Type', 'Floor Mat Supply rollback uses the exact Unicode en dash');

const mobileStart = app.indexOf('  function normalizeMobile(value){');
const mobileEnd = app.indexOf('  function findVehicleByNumber(value,excludeId=', mobileStart);
assert.ok(mobileStart >= 0 && mobileEnd > mobileStart, 'shared customer mobile normalizer and lookup exist');
const directory = { customers: [
  { id: 'customer-a', name: 'Customer A', phone: '+919824823200' },
  { id: 'customer-b', name: 'Customer B', phone: '+971501234567' }
] };
const mobile = new Function('db', app.slice(mobileStart, mobileEnd) + '; return {normalizeMobile,formatE164Mobile,findCustomerByMobile};')(directory);
assert.equal(mobile.formatE164Mobile('09824823200'), '+919824823200', 'Indian mobile normalizes to E.164');
assert.equal(mobile.findCustomerByMobile('09824823200')?.id, 'customer-a', 'duplicate detection normalizes domestic trunk prefix');
assert.equal(mobile.findCustomerByMobile('+91 98248 23200', 'customer-a'), null, 'customer edit may retain its own normalized phone');
assert.equal(mobile.findCustomerByMobile('00971501234567')?.id, 'customer-b', 'duplicate detection normalizes international 00 prefix');
assert.match(app, /function addCustomerForm[\s\S]*?findCustomerByMobile\(phone\)[\s\S]*?if\(duplicate\)/, 'customer creation blocks an existing normalized mobile number');
assert.match(app, /function editCustomerForm[\s\S]*?findCustomerByMobile\(phone,customerId\)[\s\S]*?if\(duplicate\)/, 'customer edits block duplicates but exclude the current customer');
assert.match(phoneGuard, /DUPLICATE_CUSTOMER_MOBILE/, 'database guard rejects duplicate normalized mobile numbers');
assert.match(syncMerge, /perform public\.washdesk_assert_unique_customer_keys\(v_merged\)/, 'canonical server-side merge applies the unique customer/mobile guard after merging device snapshots');
console.log('PASS: service rename/rollback map parity and cross-device customer mobile uniqueness guards.');
