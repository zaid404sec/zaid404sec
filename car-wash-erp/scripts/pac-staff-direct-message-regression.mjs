import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const [app, client, api] = await Promise.all([
  readFile(new URL('index.html', root), 'utf8'),
  readFile(new URL('src/communications.js', root), 'utf8'),
  readFile(new URL('supabase/functions/communication-api/index.ts', root), 'utf8')
]);

// The UI eligibility hint must match the server's accepted mobile-number formats.
const mobileHelperStart = app.indexOf('  function staffHasValidMessageNumber(value){');
const mobileHelperEnd = app.indexOf('  function staffDirectMessageCard(){', mobileHelperStart);
assert.ok(mobileHelperStart >= 0 && mobileHelperEnd > mobileHelperStart, 'shared mobile readiness helper exists');
const mobileHelperSandbox = {};
vm.runInNewContext(app.slice(mobileHelperStart, mobileHelperEnd) + '\nthis.result=staffHasValidMessageNumber;', mobileHelperSandbox);
const hasValidMobile = mobileHelperSandbox.result;
assert.equal(hasValidMobile('9876543210'), true, '10-digit Indian mobile is accepted');
assert.equal(hasValidMobile('+91 98765 43210'), true, 'Indian E.164 mobile is accepted');
assert.equal(hasValidMobile('+447911123456'), true, 'international E.164 mobile is accepted');
assert.equal(hasValidMobile('98765432'), false, '8-digit values are not shown as valid mobiles');
assert.equal(hasValidMobile('987654321'), false, '9-digit values are not shown as valid mobiles');
assert.equal(hasValidMobile('1234567890123456'), false, 'overlong values are not shown as valid mobiles');

// The Staff page must expose named checkbox recipients and a manual queue form,
// while hiding the control from non-Owner sessions.
assert.match(app, /function staffDirectMessageCard\(\)[\s\S]*?role!=='owner'[\s\S]*?id="staff-message-form"/, 'manual messaging UI is Owner-only');
assert.match(app, /name="staff_message_recipient"/, 'manual staff recipients are individually selectable');
assert.match(app, /staff-message-recipient-preview/, 'the UI previews the exact selected recipient names');
assert.match(app, /id="staff-message-channel"[\s\S]*?whatsapp[\s\S]*?sms[\s\S]*?voice/, 'WhatsApp, SMS and voice are selectable channels');
assert.match(app, /id="staff-message-status"/, 'manual queue has a visible result/status region');
assert.match(app, /addEventListener\('submit',sendStaffDirectMessage\)/, 'the staff message form is wired to its submit handler');
assert.match(app, /Queue a separate '\+channel\.toUpperCase\(\)[\s\S]*?window\.confirm/, 'the Owner confirms the named recipients and channel before queueing');
assert.match(app, /not delivery confirmation|not proof of provider delivery/, 'the UI distinguishes queue acknowledgement from delivery');

// Exercise the actual recipient preview and submit handler with synthetic staff.
const previewStart = app.indexOf('  function updateStaffMessageRecipientPreview()');
const submitEnd = app.indexOf('\n  function ', app.indexOf('  async function sendStaffDirectMessage(', previewStart) + 10);
assert.ok(previewStart >= 0 && submitEnd > previewStart, 'recipient preview and submit functions are present');
const handlers = app.slice(previewStart, submitEnd);
const staff = [
  { id:'staff-a', name:'Asha Patel', role:'Washer', phone:'+919876543210' },
  { id:'staff-b', name:'Ravi Shah', role:'Supervisor', phone:'+919123456789' },
  { id:'staff-c', name:'No Mobile', role:'Helper', phone:'' }
];
const checkboxes = [
  { value:'staff-a' },
  { value:'staff-b' }
];
const preview = { textContent:'' };
const status = { textContent:'' };
const submit = { disabled:false };
let capturedRequest = null;
let jobsRead = false;
const form = {
  dataset:{},
  elements:{
    namedItem(name) {
      return name === 'channel' ? { value:'whatsapp' } : { value:'Operational shift update' };
    }
  },
  querySelectorAll:()=>checkboxes,
  querySelector:()=>submit
};
const sandbox = {
  db:{staff},
  document:{
    getElementById(id){ return id==='staff-message-recipient-preview'?preview:id==='staff-message-status'?status:null; },
    querySelectorAll:()=>checkboxes
  },
  window:{
    confirm:()=>true,
    crypto:{randomUUID:()=> '123e4567-e89b-42d3-a456-426614174000'},
    PrimeAutoCareMessaging:{
      async staffMessage(args){capturedRequest=args;return {ok:true,queued:2,duplicate:0,campaign_id:'123e4567-e89b-42d3-a456-426614174000'};},
      async jobs(){jobsRead=true;return {jobs:[
        {campaign_id:'123e4567-e89b-42d3-a456-426614174000',recipient_name:'Asha Patel',status:'accepted',provider_status:'accepted'},
        {campaign_id:'123e4567-e89b-42d3-a456-426614174000',recipient_name:'Ravi Shah',status:'delivered',provider_status:'delivered'}
      ]};}
    }
  },
  notify:()=>{},
  id:()=> 'fallback-request-id',
  console
};
vm.runInNewContext(handlers,sandbox,{filename:'staff-direct-message-handlers.js'});
sandbox.updateStaffMessageRecipientPreview();
assert.equal(preview.textContent,'2 selected: Asha Patel, Ravi Shah','recipient preview shows only checked staff names');
let prevented=false;
await sandbox.sendStaffDirectMessage({
  preventDefault(){prevented=true;},
  currentTarget:form
});
assert.equal(prevented,true,'submit prevents browser navigation');
assert.deepEqual(Array.from(capturedRequest.staffIds),['staff-a','staff-b'],'only checked staff IDs are submitted');
assert.equal(capturedRequest.channel,'whatsapp');
assert.equal(capturedRequest.message,'Operational shift update');
assert.equal(capturedRequest.database.staff.length,3,'the client syncs the shared database but does not choose recipient phones');
assert.equal(Object.hasOwn(capturedRequest,'phone'),false,'the client never supplies a recipient phone');
assert.equal(jobsRead,true,'per-recipient provider status is refreshed after queuing');
assert.match(status.textContent,/Asha Patel — accepted/);
assert.match(status.textContent,/Ravi Shah — delivered/);
assert.match(status.textContent,/not delivery confirmation/);
assert.equal(submit.disabled,false,'submit control is re-enabled after completion');

// Test the actual shared-cloud client connector: sync happens before the
// Owner-only API call, and the wire payload contains IDs rather than phones.
const callOrder=[];
let requestBody=null;
const windowObject={
  WashDeskCloud:{
    async getApiContext(){return {url:'https://unit.test',anonKey:'public-test-key',accessToken:'owner-session'};},
    async syncNow(database){callOrder.push('sync');assert.equal(database.marker,'synthetic-db');}
  }
};
const clientContext={
  window:windowObject,
  fetch:async(url,options)=>{
    callOrder.push('request');
    assert.equal(url,'https://unit.test/functions/v1/communication-api');
    requestBody=JSON.parse(options.body);
    return {ok:true,json:async()=>({ok:true,queued:2})};
  },
  Uint8Array,
  crypto:{getRandomValues(bytes){for(let i=0;i<bytes.length;i++)bytes[i]=(i*17+23)&255;return bytes;}},
  btoa:()=> '',
  console
};
vm.runInNewContext(client,clientContext,{filename:'communications.js'});
const clientResult=await windowObject.PrimeAutoCareMessaging.staffMessage({
  staffIds:['staff-a','staff-b'],
  channel:'sms',
  message:'Bring the service checklist',
  database:{marker:'synthetic-db'}
});
assert.deepEqual(callOrder,['sync','request'],'shared data sync completes before the secure API request');
assert.equal(requestBody.action,'staff-message');
assert.deepEqual(requestBody.staff_ids,['staff-a','staff-b']);
assert.equal(requestBody.channel,'sms');
assert.equal(requestBody.message,'Bring the service checklist');
assert.match(requestBody.request_id,/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,'client generates a valid v4 UUID even when randomUUID is unavailable');
assert.equal(Object.hasOwn(requestBody,'phone'),false,'wire request contains no client-supplied recipient phone');
assert.equal(clientResult.queued,2);

// The server re-resolves phone numbers from the authenticated Owner workspace,
// rejects non-Owner callers, and queues a distinct idempotent service job.
const actionStart=api.indexOf("if (action === 'staff-message')");
const actionEnd=api.indexOf("if (action === 'invoice')",actionStart);
assert.ok(actionStart>=0&&actionEnd>actionStart,'secure manual staff-message action exists');
const action=api.slice(actionStart,actionEnd);
assert.match(action,/member\.role !== 'owner'/,'only Owner may queue staff messages');
assert.match(action,/payload\.staff/,'server uses the shared workspace staff directory');
assert.match(action,/new Map<string,any>\(staffRows\.map/,'server resolves every recipient by stable staff ID');
assert.match(action,/normalizePhone\(staff\?\.phone\)/,'server validates the saved staff phone number');
assert.match(action,/selectedIds\.length > 30/,'server enforces the maximum recipient count');
assert.match(action,/attendanceChannelReadiness\(channel,settings\)/,'server requires selected provider readiness');
assert.match(action,/readiness\.automationWorker\.ready/,'server requires the secure queue worker');
assert.match(action,/purpose:'service'/,'staff message is classified as operational service communication');
assert.match(action,/key:'staff-manual:'\+requestId/,'each selected staff recipient has a distinct idempotency key');
assert.match(action,/status:'queued'/,'server returns the queued state explicitly');
assert.match(action,/campaign_id:requestId/,'server returns the batch ID for recipient status tracking');
assert.doesNotMatch(action,/body\.(?:phone|recipient_phone|recipient_e164)/,'server never trusts a client-supplied phone number');

console.log('PASS: Owner-only manual staff messaging, named recipient preview, selected-recipient sync, provider status display, server-side recipient resolution, channel readiness, queue-worker gate and per-staff idempotency.');
