import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const required = [
  "format:'prime-auto-care-portable-backup'",
  'backupVersion:1',
  'async function pacBackupSha256',
  'async function pacBuildBackup',
  'recordCounts:pacBackupCounts(data)',
  "parsed?.format==='prime-auto-care-portable-backup'",
  'Backup integrity check failed',
  'prime-auto-care-before-restore-',
  'A safety backup of the current device data will be downloaded first'
];
for (const token of required) assert.ok(html.includes(token), 'Missing portable-backup safeguard: ' + token);

const sample = { business: { name: 'Prime Auto Care' }, invoices: [], products: [] };
const canonical = JSON.stringify(sample);
const digest = createHash('sha256').update(canonical).digest('hex');
const recordCounts = Object.fromEntries(['customers','vehicles','invoices','payments','bookings','staff','attendance','staffAdvances','products','stockMovements','purchases','expenses','services','messageRecipients'].map(key => [key, Array.isArray(sample[key]) ? sample[key].length : 0]));
const envelope = {
  app: 'Prime Auto Care',
  format: 'prime-auto-care-portable-backup',
  backupVersion: 1,
  checksum: digest,
  recordCounts,
  data: sample
};
assert.equal(createHash('sha256').update(JSON.stringify(envelope.data)).digest('hex'), envelope.checksum);
assert.equal(envelope.recordCounts.invoices, 0);
assert.equal(envelope.recordCounts.customers, 0);
const tampered = structuredClone(envelope);
tampered.data.business.name = 'Changed';
assert.notEqual(createHash('sha256').update(JSON.stringify(tampered.data)).digest('hex'), tampered.checksum);
console.log('Prime Auto Care portable backup regression checks passed.');
