import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const app = await readFile(new URL('index.html', root), 'utf8');
const cloud = await readFile(new URL('src/cloud-sync.js', root), 'utf8');
const migration = await readFile(new URL('supabase/migrations/20270101000100_pac_vehicle_archive_uniqueness.sql', root), 'utf8');
const migrationTest = await readFile(new URL('scripts/pac-vehicle-archive-migration-test.sql', root), 'utf8');

function extractFunction(source, name, nextName) {
  const start = source.indexOf('function ' + name + '(');
  const end = source.indexOf('function ' + nextName + '(', start);
  assert.ok(start >= 0 && end > start, 'Could not isolate actual function ' + name);
  return source.slice(start, end).trim();
}

const archivedSource = extractFunction(app, 'isVehicleArchived', 'activeCustomerVehicles');
const activeSource = extractFunction(app, 'activeCustomerVehicles', 'findVehicleByNumber');
const findSource = extractFunction(app, 'findVehicleByNumber', 'renderBillCustomerMatches');
const eventSource = extractFunction(app, 'vehicleLifecycleEvent', 'notify');
const isVehicleArchived = new Function('return (' + archivedSource + ')')();
const db = { vehicles: [
  { id:'active-a', customerId:'cust-a', number:'GJ05AB1234' },
  { id:'archived-a', customerId:'cust-a', number:'GJ05CD5678', archivedAt:1735689600000 },
  { id:'active-b', customerId:'cust-b', number:'GJ-05 EF-9012' }
] };
const activeCustomerVehicles = new Function('db','isVehicleArchived','return (' + activeSource + ')')(db,isVehicleArchived);
const findVehicleByNumber = new Function('db','isVehicleArchived','normalizeVehicleNumber','return (' + findSource + ')')(db,isVehicleArchived,value=>String(value||'').toUpperCase().replace(/[^A-Z0-9]/g,''));
const vehicleLifecycleEvent = new Function('return (' + eventSource + ')')();

assert.equal(isVehicleArchived(db.vehicles[0]), false, 'Legacy vehicles without archive metadata remain active');
assert.equal(isVehicleArchived(db.vehicles[1]), true, 'Non-empty archivedAt marks a vehicle archived');
assert.equal(isVehicleArchived({archivedAt:null}), false, 'A null archive marker means active');
assert.deepEqual(activeCustomerVehicles('cust-a').map(v=>v.id), ['active-a'], 'Active customer selector excludes archived vehicles without deleting them');
assert.equal(findVehicleByNumber('gj05ab1234')?.id, 'active-a', 'Active plate lookup is normalized');
assert.equal(findVehicleByNumber('GJ05CD5678'), null, 'Archived plates are not returned by active duplicate lookup');
assert.equal(findVehicleByNumber('GJ05AB1234','active-a'), null, 'Edit self-exclusion allows the same active vehicle to retain its plate');
assert.equal(findVehicleByNumber('GJ05EF9012')?.id, 'active-b', 'Duplicate active plates are found across customers');
const editEvent = vehicleLifecycleEvent('op-edit','2027-01-01T10:00:00.000Z','edited',{actorId:'owner-1',actorLabel:'Owner'},'Corrected plate',{number:'OLD'},{number:'NEW'});
assert.deepEqual(editEvent,{id:'op-edit',action:'edited',at:'2027-01-01T10:00:00.000Z',actorId:'owner-1',actorLabel:'Owner',reason:'Corrected plate',before:{number:'OLD'},after:{number:'NEW'}},'Lifecycle event records stable operation ID, actor, reason and before/after values');

const addStart=app.indexOf('function addVehicleForm(cid){');
const editHelperStart=app.indexOf('function vehicleLifecycleHistory(vehicle){',addStart);
assert.ok(addStart>=0&&editHelperStart>addStart,'Add Vehicle handler exists before lifecycle helpers');
const addSource=app.slice(addStart,editHelperStart);
assert.match(addSource,/requireOnlineVehicleOwner/,'Add Vehicle requires the online Workspace Owner');
assert.match(addSource,/name="operationId"/,'Add Vehicle retains its stable operation ID for retry');
assert.match(addSource,/id:eventId/,'Add Vehicle uses the operation ID as its stable vehicle record ID');
assert.match(addSource,/commitOwnerVehicleMutation/,'Add Vehicle uses the canonical cloud commit boundary');
assert.match(addSource,/vehicleLifecycleEvent\(eventId,eventAt,'created'/,'Vehicle creation appends a lifecycle audit event');
assert.doesNotMatch(addSource,/if\(!save\(\)\)return/,'Add Vehicle does not claim success after a local-only save');
const loyaltySource=extractFunction(app,'vehicleLoyaltySummary','vehicleVisitCount');
const loyaltyDb={invoices:[
  {id:'old-invoice',customerId:'cust-a',vehicleId:'archived-a',vehicleNumber:'GJ05AB1234',vehicleType:'Private Car',lines:[],grandTotal:500},
  {id:'legacy-invoice',customerId:'cust-a',vehicleNumber:'GJ05AB1234',vehicleType:'Private Car',lines:[],grandTotal:300}
]};
const loyaltySummary=new Function('db','normalizeVehicleNumber','vehicleIsTaxi','pacIsEligibleWashInvoice','paid','PAC_LOYALTY_REQUIRED_PAID_WASHES','return ('+loyaltySource+')')(loyaltyDb,value=>String(value||'').toUpperCase().replace(/[^A-Z0-9]/g,''),()=>false,()=>true,invoice=>invoice.grandTotal,5);
assert.equal(loyaltySummary('archived-a','cust-a','GJ05AB1234').paidWashCount,2,'Original vehicle retains its own ID-linked and legacy plate history');
assert.equal(loyaltySummary('new-successor','cust-a','GJ05AB1234').paidWashCount,1,'A reused registration cannot transfer ID-linked loyalty visits from an archived vehicle; only legacy invoices without vehicleId use plate fallback');
const editStart = app.indexOf('function editVehicleForm(cid,vehicleId){');
const editEnd = app.indexOf('function archiveVehicleForm(cid,vehicleId){', editStart);
const archiveStart = editEnd;
const archiveEnd = app.indexOf('function restoreVehicleForm(cid,vehicleId){', archiveStart);
const restoreStart = archiveEnd;
const restoreEnd = app.indexOf('function openPaymentConfirmationWhatsApp(', restoreStart);
assert.ok(editStart>=0 && editEnd>editStart && archiveEnd>archiveStart && restoreEnd>restoreStart, 'All three Owner vehicle lifecycle handlers exist');
const editSource=app.slice(editStart,editEnd),archiveSource=app.slice(archiveStart,archiveEnd),restoreSource=app.slice(restoreStart,restoreEnd);
for (const [name,source] of [['edit',editSource],['archive',archiveSource],['restore',restoreSource]]) {
  assert.match(source,/requireOnlineVehicleOwner/,name+' requires online Owner authorization');
  assert.match(source,/commitOwnerVehicleMutation/,name+' uses the canonical Owner cloud commit');
  assert.match(source,/operationId/,name+' retains a stable operation ID for retry');
  assert.match(source,/lifecycleHistory/,name+' appends an immutable lifecycle history event');
}
assert.match(editSource,/findVehicleByNumber\(number,current\.id\)/,'Edit excludes current vehicle from active duplicate lookup');
assert.match(editSource,/reason\.length<5/,'Material vehicle edits require a reason');
assert.match(editSource,/current\.number=number/,'Edit updates the existing stable vehicle row');
assert.doesNotMatch(editSource,/current\.id\s*=|current\.customerId\s*=/,'Edit never changes vehicle ID or silently transfers customer');
assert.match(archiveSource,/current\.archivedAt=eventAt/,'Remove archives instead of deleting');
assert.match(archiveSource,/current\.archivedReason=reasonText/,'Archive keeps a human-readable reason');
assert.match(archiveSource,/current\.archivedBy=actor\.actorId/,'Archive records Owner actor');
assert.doesNotMatch(archiveSource,/db\.vehicles\.splice|delete\s+current|markRecordDeleted\(['"]vehicles/,'Archive never removes the vehicle or creates a hard-delete tombstone');
assert.match(restoreSource,/findVehicleByNumber\(current\.number,current\.id\)/,'Restore rejects an active registration conflict');
assert.match(restoreSource,/current\.archivedAt=null/,'Restore reactivates the same stable record');

assert.match(app,/data-vehicle-edit=/,'Customer Profile renders Edit control');
assert.match(app,/data-vehicle-archive=/,'Customer Profile renders Remove/archive control');
assert.match(app,/data-vehicle-restore=/,'Archived history renders Restore control');
assert.match(app,/if\(b\.dataset\.vehicleEdit\)\{editVehicleForm/,'Delegated click handler dispatches Edit');
assert.match(app,/if\(b\.dataset\.vehicleArchive\)\{archiveVehicleForm/,'Delegated click handler dispatches Archive');
assert.match(app,/if\(b\.dataset\.vehicleRestore\)\{restoreVehicleForm/,'Delegated click handler dispatches Restore');
assert.match(app,/function renderCustomerVehicleRows\(cid,activeVehicles,archivedVehicles\)/,'Profile has separate active and archived vehicle lists');
assert.match(app,/data-customer-id="'\+esc\(cid\)\+'">Edit/,'Edit action carries its customer context');
assert.match(app,/data-customer-id="'\+esc\(cid\)\+'">Remove/,'Archive action carries its customer context');
assert.match(app,/data-customer-id="'\+esc\(cid\)\+'">Restore/,'Restore action carries its customer context');
assert.match(app,/function activeCustomerVehicles\(customerId\)/,'Shared active vehicle selector helper exists');
assert.match(app,/vehicleEligibleForLoyalty\(vehicle\)[\s\S]*!isVehicleArchived\(vehicle\)/,'Archived vehicles cannot earn loyalty eligibility');
assert.match(app,/const rows=db\.vehicles\.filter\(v=>!isVehicleArchived\(v\)/,'New Bill saved vehicle selector excludes archived rows');
assert.match(app,/const vehicleOptions=db\.vehicles\.filter\(v=>!isVehicleArchived\(v\)/,'Initial New Bill vehicle options exclude archived rows');
assert.match(app,/if\(selectedVehicle&&isVehicleArchived\(selectedVehicle\)\)/,'New Bill submission rejects an archived vehicle even if a stale selector submits it');
assert.match(app,/const vehicle=db\.vehicles\.find\(v=>!isVehicleArchived\(v\)&&normalizeVehicleNumber\(v\.number\)===normalizeVehicleNumber\(booking\.vehicle_number/,'Booking completion uses active vehicle records');
assert.match(app,/let vehicle=db\.vehicles\.find\(v=>!isVehicleArchived\(v\)&&normalizeVehicleNumber\(v\.number\)===normalizeVehicleNumber\(vehicleNumber\)/,'Booking completion creates an active record if a previously archived plate returns');
assert.match(app,/function commitOwnerVehicleMutation\(snapshot,label\)/,'Lifecycle mutation has a centralized cloud commit/rollback boundary');
assert.match(app,/const confirmed=await cloud\.syncNow\(db\);[\s\S]*confirmed!==true/,'No success is reported before canonical cloud acknowledgement');
assert.match(app,/server may have committed before an acknowledgement was lost/,'Lost acknowledgement is reported as an uncertain commit, not definite rollback');

assert.match(migration,/PAC_RELEASE_GATE_BLOCKED/,'Production migration has a hard Owner backup/restore/staging/approval gate');
assert.match(migration,/archivedAt/,'Registration validator recognizes archive metadata');
assert.match(migration,/where nullif\(btrim\(coalesce\(item->>'archivedAt', ''\)\), ''\) is null/,'Only active and legacy vehicles reserve active registrations');
assert.match(migration,/revoke all on function public\.washdesk_assert_unique_customer_keys\(jsonb\) from public/i,'Internal validator execution is revoked from PUBLIC');
assert.match(migration,/revoke all on function public\.washdesk_assert_unique_customer_keys\(jsonb\) from anon/i,'Internal validator execution is revoked from anon');
assert.match(migration,/grant execute on function public\.washdesk_assert_unique_customer_keys\(jsonb\) to authenticated/i,'Authenticated canonical Owner merge retains execute permission');
assert.match(migrationTest,/archived registration|archivedAt/i,'Disposable PostgreSQL tests include archived vehicle state');
assert.match(migrationTest,/DUPLICATE_VEHICLE_REGISTRATION/,'Disposable PostgreSQL tests enforce active registration uniqueness');

console.log('PASS: actual vehicle archive/active selector helpers, stable-ID edit, Owner-only cloud commit boundary, archive/restore audit, no hard delete, active picker/loyalty/booking guards and gated PostgreSQL migration contract.');
console.log('NOTE: CI and isolated database tests are not physical Android/Windows UAT. Production migration and live Owner vehicle changes remain blocked pending the documented backup/restore/security/approval gates.');
