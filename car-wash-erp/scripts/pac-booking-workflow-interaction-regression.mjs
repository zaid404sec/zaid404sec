import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const [app, api] = await Promise.all([
  readFile(new URL('index.html', root), 'utf8'),
  readFile(new URL('supabase/functions/booking-api/index.ts', root), 'utf8')
]);

const bookingSectionStart = app.indexOf('  function openBookingDetails(bookingId){');
const bookingSectionEnd = app.indexOf('\n  async function submitBookingFilterForm', bookingSectionStart);
assert.ok(bookingSectionStart >= 0 && bookingSectionEnd > bookingSectionStart, 'booking details, quick filters and renderer source are present');
const bookingSection = app.slice(bookingSectionStart, bookingSectionEnd);

const sampleBookings = [
  { id:'11111111-1111-4111-8111-111111111111', booking_code:'PAC-PENDING-001', booking_date:'2026-12-30', start_time:'10:00', customer_name:'Pending Customer', customer_phone:'+919900000001', vehicle_number:'GJ05AB1111', vehicle_type:'Private Car', service_type:'Foam Wash', duration_minutes:30, status:'pending', is_urgent:true, notes:'Please call on arrival', source:'website' },
  { id:'22222222-2222-4222-8222-222222222222', booking_code:'PAC-CONFIRMED-001', booking_date:'2026-12-30', start_time:'11:00', customer_name:'Confirmed Customer', customer_phone:'+919900000002', vehicle_number:'GJ05AB2222', vehicle_type:'Private SUV', service_type:'Regular Wash', duration_minutes:30, status:'confirmed', is_urgent:false, notes:'', source:'website' },
  { id:'33333333-3333-4333-8333-333333333333', booking_code:'PAC-RESCHEDULED-001', booking_date:'2026-12-31', start_time:'12:00', customer_name:'Rescheduled Customer', customer_phone:'+919900000003', vehicle_number:'GJ05AB3333', vehicle_type:'Taxi', service_type:'Wax & Shine', duration_minutes:60, status:'rescheduled', is_urgent:false, notes:'Changed by Owner', source:'staff' }
];
const scope = {
  bookingState: { bookings: sampleBookings, settings: { opening_time:'08:30', closing_time:'19:30', slot_minutes:30, slot_capacity:2, horizon_days:14, public_enabled:true }, permissions:{is_owner:true,can_decide_bookings:true,notification_device_count:0}, authorisedDevices:[], deviceRequests:[], filters:{}, loading:false },
  today: () => '2026-12-30',
  navigator: { userAgent:'PrimeAutoCare regression harness' },
  esc: value => String(value ?? '').replace(/[&<>\"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'}[ch])),
  bookingDateLabel: value => String(value || '—'),
  bookingStatusPill: status => '<span>'+String(status||'pending')+'</span>',
  empty: (title, desc) => '<div class="empty"><b>'+title+'</b>'+desc+'</div>',
  pageHead: (title, desc, actions='') => '<header><h2>'+title+'</h2><p>'+desc+'</p>'+actions+'</header>',
  stat: (label, value) => '<div>'+label+': '+value+'</div>',
  window: { WashDeskCloud:{ getWorkspace:()=>({role:'owner'}) } },
  PUBLIC_BOOKING_URL:'https://prime-auto-care-sigma.vercel.app/booking/',
  encodeURIComponent,
  notify: message => { throw new Error('Unexpected notification: '+message); },
  openModal: (title, body) => { scope.modal={title,body}; },
  loadBookingCenter: async force => { scope.loadCalls.push({force,filters:{...scope.bookingState.filters}}); },
  loadCalls:[],
};
const makeBookingFns = new Function('scope', 'with(scope){'+bookingSection+'; return {bookings, applyBookingQuickFilter, openBookingDetails};}');
const bookingFns = makeBookingFns(scope);

// Exercise the actual booking renderer with pending, confirmed and rescheduled records.
const rendered = bookingFns.bookings();
assert.match(rendered, /Waiting confirmation/, 'pending requests have a dedicated filter card');
assert.match(rendered, /Confirmed/, 'confirmed bookings have a dedicated filter card');
assert.match(rendered, /Active/, 'active bookings have a dedicated filter card');
assert.match(rendered, /data-booking-open=/, 'each booking row has a details action');
const detailActions = [...rendered.matchAll(/data-booking-open="([^"]+)"/g)].map(match => match[1]);
assert.deepEqual(detailActions, sampleBookings.map(booking => booking.id),
  'every rendered booking row exposes exactly its own stable booking ID for details');
assert.match(rendered, /data-status="confirmed"/, 'pending booking exposes the Accept action to the Owner');
assert.match(rendered, /data-status="rejected"/, 'pending booking exposes the Decline action to the Owner');
assert.ok(rendered.includes('data-status="rejected">Decline</button>'),
  'the Owner-facing rejection action is labelled Decline');
assert.match(rendered, /data-status="completed"/, 'confirmed booking exposes the Complete action to the Owner');
assert.match(rendered, /data-status="cancelled"/, 'confirmed booking exposes the Cancel action to the Owner');
assert.match(rendered, /data-status="confirmed"/, 'an authorised Owner sees Accept for pending bookings');
assert.match(rendered, /data-status="rejected"/, 'an authorised Owner sees Reject for pending bookings');
assert.match(rendered, /PAC-RESCHEDULED-001/, 'rescheduled bookings are present in the returned active records');

// Detail action opens the selected authoritative record and displays the useful fields.
bookingFns.openBookingDetails(sampleBookings[0].id);
assert.match(scope.modal.title, /PAC-PENDING-001/, 'details dialog identifies the selected booking');
for (const value of ['Pending Customer','+919900000001','GJ05AB1111','Foam Wash','2026-12-30','Please call on arrival']) {
  assert.ok(scope.modal.body.includes(value), 'details dialog includes '+value);
}

// The Active filter represents both confirmed and rescheduled server statuses.
await bookingFns.applyBookingQuickFilter('active');
assert.equal(scope.bookingState.filters.status, 'active');
assert.deepEqual(scope.loadCalls.at(-1), {force:true,filters:{from_date:'2026-12-30',to_date:'2027-02-28',status:'active'}});
await bookingFns.applyBookingQuickFilter('today');
assert.deepEqual(scope.bookingState.filters, {from_date:'2026-12-30',to_date:'2026-12-30'});

// The real API maps the Active filter to both valid database statuses.
assert.match(api, /if \(body\.status === 'active'\)\s*\{\s*query = query\.in\('status', \['confirmed', 'rescheduled'\]\);/);
// Accept/Reject must use the atomic status RPC rather than a client-side status patch.
const updateStart = api.indexOf("if (action === 'update-status') {");
const updateEnd = api.indexOf("if (action === 'save-settings') {", updateStart);
assert.ok(updateStart >= 0 && updateEnd > updateStart);
const updateStatus = api.slice(updateStart, updateEnd);
assert.match(updateStatus, /pac_update_booking_status_and_notify/, 'Accept/Reject use the atomic status-and-notification RPC');
assert.match(updateStatus, /if \(!canDecide\)/, 'Accept/Reject enforce authorised device permissions');
assert.match(app, /if\(b\.dataset\.bookingOpen\)\{openBookingDetails\(b\.dataset\.bookingOpen\);return\}/, 'the global click dispatcher routes View details actions');
assert.match(app, /const row=e\.target\.closest\('\[data-booking-row\]'\)[\s\S]*?openBookingDetails\(row\.dataset\.bookingRow\)/, 'clicking booking row content opens details without hijacking nested action buttons');

// Execute the real client Accept/Decline handler with controlled external actions.
const decisionStart = app.indexOf('async function updateBookingRecord(id,status){');
const decisionEnd = app.indexOf('async function saveBookingSettingsForm(event){', decisionStart);
assert.ok(decisionStart >= 0 && decisionEnd > decisionStart, 'actual booking decision handler found');
const decisionSource = app.slice(decisionStart, decisionEnd);
const decisionCalls = [];
const decisionNotices = [];
const decisionRefreshes = [];
const decisionScope = {
  bookingState:{bookings:sampleBookings},
  window:{
    prompt:()=> 'The selected wash bay is unavailable.',
    PrimeAutoCareBookings:{updateStatus:async (...args)=>{decisionCalls.push(args);return {ok:true};}}
  },
  confirm:()=>true,
  notify:message=>decisionNotices.push(message),
  saveBookingDecisionPdf:async()=>{},
  openBookingWhatsApp:async()=>{},
  loadBookingCenter:async force=>decisionRefreshes.push(force)
};
const makeDecision = new Function('scope','with(scope){'+decisionSource+'; return updateBookingRecord;}');
const updateDecision = makeDecision(decisionScope);
await updateDecision(sampleBookings[0].id,'confirmed');
await updateDecision(sampleBookings[0].id,'rejected');
assert.deepEqual(decisionCalls, [
  [sampleBookings[0].id,'confirmed',''],
  [sampleBookings[0].id,'rejected','The selected wash bay is unavailable.']
], 'Accept and Decline send the chosen booking ID, valid status and decline reason through the real API client');
assert.deepEqual(decisionRefreshes,[true,true],'each saved decision refreshes authoritative booking data');
assert.ok(decisionNotices.some(message=>message==='Booking updated.'), 'Accept reports success after the API returns');
assert.ok(decisionNotices.some(message=>message.includes('Booking rejected.')), 'Decline reports the saved rejection after the API returns');

// Exercise the actual loader to confirm a filter pressed during an in-flight fetch is not lost.
const loaderStart = app.indexOf('async function loadBookingCenter(force=false){');
const loaderEnd = app.indexOf('\n  async function submitBookingQuickForm', loaderStart);
assert.ok(loaderStart >= 0 && loaderEnd > loaderStart, 'actual booking loader source found');
const loaderSource = app.slice(loaderStart, loaderEnd);
const deferred = [];
const calls = [];
const loadScope = {
  bookingState:{loading:false,attempted:false,loaded:false,reloadRequested:false,error:'',bookings:[],filters:{from_date:'2026-12-30',to_date:'2027-02-28'},settings:{},permissions:{},authorisedDevices:[],deviceRequests:[]},
  page:'bookings', today:()=> '2026-12-30', document:{getElementById:()=>null}, render:()=>{}, console,
  window:{PrimeAutoCareBookings:{list:query=>{calls.push({...query});return new Promise(resolve=>deferred.push(resolve));}}}
};
const makeLoader = new Function('scope','with(scope){'+loaderSource+'; return loadBookingCenter;}');
const load = makeLoader(loadScope);
const firstLoad = load(true);
await new Promise(resolve=>setTimeout(resolve,0));
assert.equal(calls.length,1,'the first booking fetch starts once');
loadScope.bookingState.filters={from_date:'2026-12-30',to_date:'2027-02-28',status:'active'};
await load(true);
assert.equal(loadScope.bookingState.reloadRequested,true,'a forced refresh while loading is queued instead of discarded');
deferred[0]({bookings:[sampleBookings[0]],settings:{},permissions:{is_owner:true},authorised_devices:[],decision_requests:[]});
await firstLoad;
for(let i=0;i<20 && calls.length<2;i++) await new Promise(resolve=>setTimeout(resolve,0));
assert.equal(calls.length,2,'queued filter starts a second authoritative request');
assert.equal(calls[1].status,'active','the second request uses the most recent filter');
deferred[1]({bookings:[sampleBookings[1],sampleBookings[2]],settings:{},permissions:{is_owner:true},authorised_devices:[],decision_requests:[]});
for(let i=0;i<20 && loadScope.bookingState.loading;i++) await new Promise(resolve=>setTimeout(resolve,0));
assert.deepEqual(loadScope.bookingState.bookings.map(x=>x.id),[sampleBookings[1].id,sampleBookings[2].id],'the newest filtered result replaces stale data');

console.log('PASS: Booking details, Today/Waiting/Confirmed/Active filters, atomic Accept/Reject backend path, and queued in-flight filter refresh.');
console.log('NOTE: This source-level regression does not prove production booking writes, physical device clicks or remote push delivery.');