import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const [app, api, connector, worker, migration] = await Promise.all([
  readFile(new URL('index.html', root), 'utf8'),
  readFile(new URL('supabase/functions/communication-api/index.ts', root), 'utf8'),
  readFile(new URL('src/communications.js', root), 'utf8'),
  readFile(new URL('supabase/functions/communication-worker/index.ts', root), 'utf8'),
  readFile(new URL('supabase/migrations/20261229000100_pac_staff_attendance_messaging.sql', root), 'utf8')
]);

const actionStart = api.indexOf("if (action === 'staff-attendance') {");
const actionEnd = api.indexOf("if (action === 'invoice') {", actionStart);
assert.ok(actionStart >= 0 && actionEnd > actionStart, 'staff-attendance API action exists');
const action = api.slice(actionStart, actionEnd);
assert.match(action, /member\.role !== 'owner'/, 'only the workspace Owner can queue attendance messages');
assert.match(action, /settings\.staff_attendance_enabled !== true/, 'attendance messages fail closed until explicitly enabled');
assert.match(action, /readiness\.automationWorker\.ready/, 'queue worker must be configured before jobs can be created');
assert.match(action, /attendanceChannelReadiness\(channel,settings\)/, 'selected channel credentials and approved templates are required');
assert.match(action, /savedAttendance\[eventField\[eventType\]\]/, 'the API checks each event against the saved attendance timestamp');
assert.match(action, /\['Present','Half Day'\]\.includes\(String\(savedAttendance\.status \|\| ''\)\)/, 'absent or cleared attendance cannot trigger a staff message');
assert.match(action, /purpose:'service'/, 'attendance notifications use the existing transactional service queue');
assert.match(action, /campaignId:crypto\.randomUUID\(\)/, 'queue rows use UUID campaign IDs required by the database column');
assert.match(action, /key:'attendance:'\+date\+':'\+staffId/, 'attendance jobs are deduplicated by event identity');
assert.match(action, /insertJobs\(service,rows\)/, 'attendance jobs use the existing idempotent insert path');
assert.ok(action.includes('!/^\\d{4}-\\d{2}-\\d{2}$/'), 'attendance date validator uses digit classes, not escaped literal backslashes');
assert.ok(action.includes('/^([01]\\d|2[0-3]):[0-5]\\d$/'), 'attendance time validator checks valid 24-hour HH:mm values');
assert.ok(action.includes('/\\{[a-z_]+\\}/i'), 'voice template rejects unresolved placeholders');
assert.ok(api.includes("replace(/\\D/g, '')"), 'voice caller ID removes non-digits correctly');
assert.ok(api.includes('/^1(?:40|60)\\d{2,}$/'), 'voice caller ID checks a 140/160 series');
assert.ok(!action.includes('!/^\\\\d{4}'), 'date validator is not over-escaped');
assert.match(api, /staff_attendance_channels text\[\]|staff_attendance_enabled/, 'API accepts the attendance settings fields');
assert.match(api, /attendance_providers: attendanceProviders/, 'status response exposes attendance-specific readiness');
assert.match(api, /META_APP_SECRET \(delivery status webhook\)/, 'WhatsApp attendance readiness includes verified status webhooks');
assert.match(api, /EXOTEL_WEBHOOK_TOKEN \(delivery status callback\)/, 'Exotel attendance readiness includes secure status callbacks');
assert.equal((api.match(/EXOTEL_WEBHOOK_TOKEN \(delivery status callback\)/g)||[]).length, 4, 'campaign and attendance readiness cover SMS and voice delivery callbacks');
assert.match(api, /if \(mergedConfig\.staff_attendance_enabled === true\)/, 'the API validates providers before enabling attendance automation');

assert.match(migration, /staff_attendance_enabled boolean not null default false/, 'migration defaults messaging to disabled');
assert.match(migration, /staff_attendance_channels text\[\] not null default array\[\]::text\[\]/, 'no delivery channel is enabled by default');
assert.match(migration, /staff_attendance_events text\[\] not null default array\[\]::text\[\]/, 'no attendance event is enabled by default');
assert.match(migration, /pac_staff_attendance_channels_valid/, 'delivery channels are constrained to the approved list');
assert.match(migration, /pac_staff_attendance_events_valid/, 'attendance event names are constrained');
assert.match(migration, /alter table public\.pac_communication_settings[\s\S]*?add column if not exists/, 'migration is additive and does not recreate the settings table');

const attendanceStart = app.indexOf('function saveStaffAttendance(e){');
const attendanceEnd = app.indexOf('function addStaffForm(st){', attendanceStart);
assert.ok(attendanceStart >= 0 && attendanceEnd > attendanceStart, 'staff attendance save handler exists');
const attendanceSave = app.slice(attendanceStart, attendanceEnd);
const successfulSave = attendanceSave.indexOf('if(!save())');
const queueCall = attendanceSave.indexOf('messaging.attendance({events:attendanceEvents,database:db})');
assert.ok(successfulSave >= 0 && queueCall > successfulSave, 'notifications are attempted only after attendance save succeeds');
assert.match(attendanceSave, /next&&next!==previous/, 'only newly changed non-empty attendance times create notification events');
assert.match(attendanceSave, /const rollback=\(\)=>\{db\.attendance=attendanceBefore/, 'invalid later rows restore earlier in-memory attendance mutations');
assert.match(attendanceSave, /rollback\(\);notify\('Enter working hours/, 'invalid hours roll back the whole attendance edit');
assert.match(attendanceSave, /attendanceEvents\.push\(\{staff_id:/, 'event payload references staff and exact saved date/time without a client-supplied phone');

const panelStart = app.indexOf('function staffAttendanceMessagingSettingsHtml(){');
const panelEnd = app.indexOf('function offers(){', panelStart);
assert.ok(panelStart >= 0 && panelEnd > panelStart, 'staff attendance settings panel exists');
const panel = app.slice(panelStart, panelEnd);
assert.match(panel, /getWorkspace\?\.\(\)\?\.role!=='owner'/, 'settings panel is hidden for non-Owner roles');
assert.match(panel, /name="staff_attendance_enabled"/, 'Owner can explicitly enable or disable attendance notifications');
for (const event of ['check_in','lunch_start','lunch_end','check_out']) assert.ok(panel.includes('value="'+event+'"'), 'Owner can select '+event);
for (const channel of ['whatsapp','sms','voice']) assert.ok(panel.includes('value="'+channel+'"'), 'Owner can select '+channel);
assert.match(panel, /A queued job is not proof of delivery|Queueing is not delivery confirmation/, 'the UI does not claim delivery from queue creation');

assert.match(connector, /async attendance\(\{events,database\}\)/, 'client connector exposes an attendance queue method');
assert.match(connector, /await ensureCloudIsCurrent\(database\)/, 'client syncs the saved attendance before requesting the queue');
assert.match(connector, /api\('staff-attendance',\{events:events\.slice\(0,80\)\}\)/, 'client bounds the queue request size');
assert.match(worker, /let templateName = String\(job\.payload\.template_name \|\| ''\)/, 'WhatsApp worker reads the Owner-approved attendance template from the job');
assert.match(worker, /job\.payload\.dlt_template_text/, 'SMS worker uses the configured registered service template');
assert.match(worker, /job\.payload\.voice_text/, 'voice worker uses the registered voice script');

const order = [];
const body = { events:[{staff_id:'staff-1',event_type:'check_in',date:'2026-12-29',value:'08:30'}] };
const sandbox = {
  window: {
    WashDeskCloud: {
      getApiContext: async () => ({url:'https://example.supabase.co',anonKey:'public-key',accessToken:'owner-session'}),
      syncNow: async database => { order.push('sync'); assert.equal(database.marker,'attendance-snapshot'); }
    }
  },
  fetch: async (url, options) => {
    order.push('fetch');
    assert.equal(url,'https://example.supabase.co/functions/v1/communication-api');
    assert.equal(options.method,'POST');
    const sent = JSON.parse(options.body);
    assert.equal(sent.action,'staff-attendance');
    assert.deepEqual(sent.events,body.events);
    return {ok:true,json:async()=>({ok:true,queued:1,duplicate:0,skipped:0})};
  }
};
vm.runInNewContext(connector,sandbox,{filename:'communications.js'});
const database={marker:'attendance-snapshot'};
const response=await sandbox.window.PrimeAutoCareMessaging.attendance({events:body.events,database});
assert.deepEqual(order,['sync','fetch'], 'saved cloud sync finishes before attendance queue request');
assert.equal(response.queued,1,'connector returns the server queue response');
const noOp=await sandbox.window.PrimeAutoCareMessaging.attendance({events:[],database});
assert.equal(noOp.queued,0,'empty attendance event lists do not call the server');
assert.deepEqual(order,['sync','fetch'],'empty event lists do not initiate another request');

console.log('PASS: Owner-only attendance notification guard, disabled defaults, saved-time verification, changed-field detection, validation rollback, client sync ordering, provider template path and idempotent queue regression.');
