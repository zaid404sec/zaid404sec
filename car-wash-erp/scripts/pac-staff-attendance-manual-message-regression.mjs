import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ATTENDANCE_MESSAGE_STATUSES,
  attendanceEventTimestamp,
  attendanceMessageEventKey,
  createAttendanceMessageDrafts,
  formatAttendanceTimeIST,
  normalizeAttendanceWhatsappPhone
} from '../src/staff-attendance-message-model.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const app = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const prepare = fs.readFileSync(path.join(root, 'scripts/prepare-assets.mjs'), 'utf8');
const packageJson = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const inventory = fs.readFileSync(path.join(root, '..', 'docs/functional-audit/button-inventory.csv'), 'utf8');
const cloudSetup = fs.readFileSync(path.join(root, 'cloud-sync-setup.sql'), 'utf8');
const syncMigration = fs.readFileSync(path.join(root, 'supabase/migrations/20270102000000_merge_staff_attendance_messages.sql'), 'utf8');

assert.deepEqual(ATTENDANCE_MESSAGE_STATUSES, [
  'DRAFT', 'OPENED_IN_WHATSAPP', 'OWNER_CONFIRMED_SENT', 'SKIPPED', 'FAILED'
]);
assert.equal(normalizeAttendanceWhatsappPhone('9824823200'), '919824823200');
assert.equal(normalizeAttendanceWhatsappPhone('+91 98248 23200'), '919824823200');
assert.equal(normalizeAttendanceWhatsappPhone('09824823200'), '919824823200');
assert.equal(normalizeAttendanceWhatsappPhone('+971 50 123 4567'), '971501234567');
assert.equal(normalizeAttendanceWhatsappPhone('12345'), '');
assert.equal(normalizeAttendanceWhatsappPhone('0000000000'), '');
assert.throws(() => attendanceEventTimestamp('2026-12-29', '24:00'), /valid attendance date/);
assert.throws(() => attendanceEventTimestamp('29-12-2026', '08:30'), /valid attendance date/);
assert.throws(() => attendanceEventTimestamp('2026-02-30', '08:30'), /invalid/);
assert.match(formatAttendanceTimeIST('2026-12-29', '08:30'), /8:30 AM IST/i);
assert.equal(attendanceEventTimestamp('2026-12-29', '08:30'), new Date('2026-12-29T08:30:00+05:30').getTime());
const staff = [
  { id: 'staff-1', name: 'Amit', phone: '+91 98248 23200' },
  { id: 'staff-2', name: 'Neha', phone: '+971 50 123 4567' },
  { id: 'staff-3', name: 'Ravi', phone: '' }
];
const events = [
  { staff_id: 'staff-1', event_type: 'check_in', date: '2026-12-29', value: '08:30' },
  { staff_id: 'staff-1', event_type: 'lunch_start', date: '2026-12-29', value: '13:05' },
  { staff_id: 'staff-2', event_type: 'lunch_end', date: '2026-12-29', value: '13:40' },
  { staff_id: 'staff-2', event_type: 'check_out', date: '2026-12-29', value: '19:00' },
  { staff_id: 'staff-3', event_type: 'check_in', date: '2026-12-29', value: '09:00' }
];
const first = createAttendanceMessageDrafts([], events, staff, { now: 1700000000000, createId: (() => { let n=0; return () => 'message-' + (++n); })() });
assert.equal(first.createdCount, 5);
assert.equal(first.messages.length, 5);
assert.equal(first.messages[0].status, 'DRAFT');
assert.equal(first.messages[0].staffName, 'Amit');
assert.equal(first.messages[0].whatsappPhone, '919824823200');
assert.equal(first.messages[0].message, 'Good morning Amit. Your check-in has been recorded at 8:30 AM IST. Have a productive day — PRIME AUTO CARE.');
assert.equal(first.messages[1].message, 'Hello Amit, your lunch break started at 1:05 PM IST. Please return at your scheduled time.');
assert.equal(first.messages[2].message, 'Hello Neha, your lunch return has been recorded at 1:40 PM IST.');
assert.equal(first.messages[3].message, 'Hello Neha, your shift has been completed. Check-out recorded at 7:00 PM IST. Thank you for your work today.');
assert.equal(first.messages[4].status, 'FAILED');
assert.match(first.messages[4].failureReason, /No valid registered staff mobile/);
const second = createAttendanceMessageDrafts(first.messages, events, staff, { now: 1800000000000, createId: () => 'should-not-be-used' });
assert.equal(second.createdCount, 0, 'saving the same attendance time again must not create a duplicate draft');
assert.equal(second.messages.length, 5);
assert.equal(attendanceMessageEventKey(events[0]), first.messages[0].eventKey);
assert.equal(createAttendanceMessageDrafts([], [events[0]], staff, { now: 10, createId: () => 'single' }).messages[0].id, 'single');
assert.throws(() => createAttendanceMessageDrafts([], [{ ...events[0], event_type: 'unknown' }], staff, { now: 10 }), /Unsupported/);

function extractFunction(name, asyncFunction = false) {
  const prefix = asyncFunction ? '  async function ' : '  function ';
  const start = app.indexOf(prefix + name + '(');
  assert.ok(start >= 0, 'missing source function ' + name);
  const next = [app.indexOf('\n  function ', start + prefix.length),
    app.indexOf('\n  async function ', start + prefix.length)].filter(position => position > start);
  return app.slice(start, next.length ? Math.min(...next) : app.length);
}
const staffFlow = extractFunction('staff');
const saveFlow = extractFunction('saveStaffAttendance');
const queueFlow = extractFunction('staffAttendanceMessageQueueHtml');
const openFlow = extractFunction('openStaffAttendanceMessage', true);
const openNextFlow = extractFunction('openNextStaffAttendanceMessage', true);
const confirmFlow = extractFunction('confirmStaffAttendanceMessageSent');
const skipFlow = extractFunction('skipStaffAttendanceMessage');
assert.match(staffFlow, /prepare_whatsapp_drafts/);
assert.match(staffFlow, /staffAttendanceMessageQueueHtml/);
assert.match(saveFlow, /createAttendanceMessageDrafts/);
assert.match(saveFlow, /if\(!save\(\)\)\{rollback\(\);return\}/);
assert.match(saveFlow, /db\.staffAttendanceMessages=messageBefore/);
assert.match(saveFlow, /messaging\.attendance\(\{events:attendanceEvents,database:db\}\)/);
assert.match(queueFlow, /DRAFT/);
assert.match(queueFlow, /OPENED_IN_WHATSAPP/);
assert.match(queueFlow, /row\.status/);
assert.match(skipFlow, /SKIPPED/);
assert.match(queueFlow, /FAILED/);
assert.match(queueFlow, /data-attendance-message-open/);
assert.match(queueFlow, /data-attendance-message-sent/);
assert.match(queueFlow, /data-attendance-message-skip/);
assert.match(openFlow, /PrimeAutoCareLinks\?\.openWhatsApp/);
assert.match(openFlow, /OPENED_IN_WHATSAPP/);
assert.match(openFlow, /FAILED/);
assert.match(openFlow, /save\(\)/);
assert.doesNotMatch(openFlow, /PrimeAutoCareMessaging/);
assert.match(openNextFlow, /status==='DRAFT'/);
assert.match(confirmFlow, /status!=='OPENED_IN_WHATSAPP'/);
assert.match(confirmFlow, /OWNER_CONFIRMED_SENT/);
assert.match(skipFlow, /SKIPPED/);
assert.match(prepare, /staff-attendance-message-model\.bundle\.js/);
assert.match(prepare, /PrimeAutoCareAttendanceMessages/);
assert.match(packageJson.scripts.validate, /pac-staff-attendance-manual-message-regression\.mjs/);
assert.match(cloudSetup, /'messageRecipients', 'staffAttendanceMessages'/, 'canonical cloud setup includes the new sync collection');
assert.match(app, /staffAttendanceMessages:\[\]/, 'blank database includes the attendance message collection');
assert.match(app, /messageRecipients','staffAttendanceMessages'\]\.forEach/, 'local saves stamp attendance-message record updates');
assert.match(app, /const collections=\[[^\]]*'messageRecipients','staffAttendanceMessages'\]/, 'client reconciliation merges attendance-message records by stable ID');

assert.match(syncMigration, /'messageRecipients', 'staffAttendanceMessages'/, 'additive migration includes the new sync collection');
assert.match(syncMigration, /create or replace function public\.washdesk_merge_sync\(p_payload jsonb\)/, 'migration extends the existing merge function rather than creating a parallel store');
const requiredIds = [
  'PAC-CHECKBOX-HTML-STAFF-ATTENDANCE-PREPARE-WHATSAPP',
  'PAC-BUTTON-HTML-STAFF-ATTENDANCE-MESSAGE-OPEN-NEXT',
  'PAC-BUTTON-HTML-STAFF-ATTENDANCE-MESSAGE-OPEN',
  'PAC-BUTTON-HTML-STAFF-ATTENDANCE-MESSAGE-MARK-SENT',
  'PAC-BUTTON-HTML-STAFF-ATTENDANCE-MESSAGE-SKIP'
];
const inventoryLines = inventory.trimEnd().split(/\r?\n/);
for (const id of requiredIds) {
  const rows = inventoryLines.filter(line => line.startsWith(id + ',') || line.startsWith('"'+id+'",'));
  assert.equal(rows.length, 1, 'attendance messaging control must have exactly one audit row: ' + id);
  assert.ok(rows[0].includes('NOT TESTED'), 'attendance messaging control must remain untested until platform execution: ' + id);
}
assert.equal(new Set(inventoryLines.slice(1).map(line => line.split(',')[0].replace(/^"|"$/g, ''))).size,
  inventoryLines.length - 1, 'functional control IDs must be unique');

console.log('PASS: UNIT-021 deterministic IST attendance templates, per-person drafts, duplicate protection, exact message states, manual WhatsApp opening, owner send confirmation and skip states.');
