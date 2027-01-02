import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildNewBillServiceRecord, findUnarchivedServiceNameDuplicate,
  normalizeServiceName, parseInrPriceToPaise, serviceAppliesToVehicle,
  snapshotServiceInvoiceLine
} from '../src/service-model.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const app = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const prep = fs.readFileSync(path.join(root, 'scripts/prepare-assets.mjs'), 'utf8');
const packageJson = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const inventory = fs.readFileSync(path.join(root, '..', 'docs/functional-audit/button-inventory.csv'), 'utf8');

assert.equal(normalizeServiceName('  Premium   Foam Wash  '), 'premium foam wash');
assert.equal(normalizeServiceName('ＰＲＥＭＩＵＭ  Foam Wash'), 'premium foam wash');
assert.equal(parseInrPriceToPaise('125'), 12500);
assert.equal(parseInrPriceToPaise('125.5'), 12550);
assert.equal(parseInrPriceToPaise('125.05'), 12505);
for (const bad of ['', '0', '0.00', '-1', '1.001', '1,000', 'NaN', '1000000000']) {
  assert.throws(() => parseInrPriceToPaise(bad), /price|INR|₹0/i);
}

const existing = { id: 'legacy-service-1', name: 'Regular   Wash', category: 'Wash',
  vehicleClass: 'Private Car', price: 500, active: true,
  prices: { private: 450, taxi: null, commercial: null, suv: null },
  taxRate: 0, description: 'Historical service' };
assert.equal(findUnarchivedServiceNameDuplicate(' regular wash ', [existing])?.id, existing.id);
assert.equal(findUnarchivedServiceNameDuplicate('Regular Wash', [{ ...existing, archivedAt: 100 }]), null);
assert.equal(findUnarchivedServiceNameDuplicate('Regular Wash', [existing], existing.id), null);
assert.equal(serviceAppliesToVehicle(existing, 'Private Car'), true);
assert.equal(serviceAppliesToVehicle(existing, 'private   car'), true);
assert.equal(serviceAppliesToVehicle(existing, 'SUV'), false);
assert.equal(serviceAppliesToVehicle({ ...existing, vehicleClass: 'All' }, 'Two Wheeler'), true);
assert.equal(serviceAppliesToVehicle({ ...existing, active: false }, 'Private Car'), false);

const draft = { name: '  Premium Foam Wash  ', category: 'Wash', vehicleClass: 'Private Car',
  price: '349.50', description: 'Foam wash service', active: true, priceConfirmed: true };
const record = buildNewBillServiceRecord(draft, [existing], {
  id: 'stable-service-attempt-1', now: 1700000000000, createdBy: 'owner-test'
});
assert.equal(record.id, 'stable-service-attempt-1');
assert.equal(record.name, 'Premium Foam Wash');
assert.equal(record.price, 349.5);
assert.equal(record.createdAt, 1700000000000);
assert.equal(record.updatedAt, record.createdAt);
assert.equal(record.createdBy, 'owner-test');
assert.equal(record.active, true);
assert.equal(record.publicBookingEnabled, false);
assert.deepEqual(record.consumption, []);
assert.equal(record.creationSource, 'new_bill');
assert.throws(() => buildNewBillServiceRecord({ ...draft, name: 'regular wash' }, [existing], { id: 'x', now: 5 }), /already exists/);
assert.throws(() => buildNewBillServiceRecord({ ...draft, category: 'Unknown' }, [], { id: 'x', now: 5 }), /category/);
assert.throws(() => buildNewBillServiceRecord({ ...draft, vehicleClass: 'Motorcycle' }, [], { id: 'x', now: 5 }), /vehicle class/);
assert.throws(() => buildNewBillServiceRecord({ ...draft, price: '12.345' }, [], { id: 'x', now: 5 }), /price|INR/);
assert.throws(() => buildNewBillServiceRecord({ ...draft, priceConfirmed: false }, [], { id: 'x', now: 5 }), /Confirm/);
assert.throws(() => buildNewBillServiceRecord({ ...draft, active: 'true' }, [], { id: 'x', now: 5 }), /Active or Inactive/);
assert.throws(() => buildNewBillServiceRecord({ ...draft, description: 'x'.repeat(501) }, [], { id: 'x', now: 5 }), /500/);

const serviceForSnapshot = { id: 'snapshot-service', name: 'Wax & Shine', price: 250,
  taxRate: 5, sac: '9987', consumption: [{ productId: 'wax-1', qtyPerService: 10, unit: 'g' }] };
const invoiceLine = snapshotServiceInvoiceLine(serviceForSnapshot, {
  name: 'Approved Wax & Shine', qty: 2, rate: 225, discount: 10, taxRate: 5, quoteRequired: true
});
serviceForSnapshot.name = 'Renamed service'; serviceForSnapshot.price = 999;
serviceForSnapshot.consumption[0].qtyPerService = 99;
assert.equal(invoiceLine.name, 'Approved Wax & Shine');
assert.equal(invoiceLine.rate, 225);
assert.equal(invoiceLine.refId, 'snapshot-service');
assert.equal(invoiceLine.quoteAmount, 225);
assert.equal(invoiceLine.discount, 10);
assert.equal(invoiceLine.consumption[0].qtyPerService, 10);
assert.throws(() => snapshotServiceInvoiceLine(serviceForSnapshot, { qty: 0, rate: 10 }), /invalid quantity/);

function extractFunction(name, asyncFunction = false) {
  const prefix = asyncFunction ? '  async function ' : '  function ';
  const start = app.indexOf(prefix + name + '(');
  assert.ok(start >= 0, 'missing source function ' + name);
  const next = [app.indexOf('\n  function ', start + prefix.length),
    app.indexOf('\n  async function ', start + prefix.length)].filter(position => position > start);
  return app.slice(start, next.length ? Math.min(...next) : app.length);
}
const createFlow = extractFunction('openBillingServiceCreateForm');
const captureFlow = extractFunction('captureBillingDraftState');
const restoreFlow = extractFunction('restoreBillingDraftState');
const commitFlow = extractFunction('commitOwnerServiceMutation', true);
const addLineFlow = extractFunction('addLine');
const billingFlow = app.slice(app.indexOf('  function billing(){'), app.indexOf('  function billLineTable(){'));
assert.match(billingFlow, /id="billing-create-service"/);
assert.match(billingFlow, /Create Service/);
assert.match(createFlow, /buildNewBillServiceRecord/);
assert.match(createFlow, /priceConfirmed/);
assert.match(createFlow, /const attempt=billingServiceCreateAttempt/);
assert.match(createFlow, /id:attempt\.id/);
assert.match(createFlow, /commitOwnerServiceMutation/);
assert.match(createFlow, /draftSnapshot/);
assert.match(createFlow, /serviceAppliesToVehicle/);
assert.doesNotMatch(createFlow, /\brender\s*\(/);
assert.doesNotMatch(createFlow, /\bsetPage\s*\(/);
assert.match(captureFlow, /billLines/);
assert.match(captureFlow, /billAttemptPaymentId/);
assert.match(restoreFlow, /bill-lines/);
assert.match(restoreFlow, /updateBillSummary/);
assert.match(restoreFlow, /selectedServiceId/);
assert.match(addLineFlow, /serviceAppliesToVehicle/);
assert.match(addLineFlow, /snapshotServiceInvoiceLine/);
assert.match(commitFlow, /workspace\?\.role!=='owner'/);
assert.match(commitFlow, /workspace\?\.workspace_id/);
assert.match(commitFlow, /!navigator\.onLine/);
assert.match(commitFlow, /syncNow/);
assert.match(commitFlow, /confirmed!==true/);
assert.match(commitFlow, /restoreDatabase\(snapshot\)/);
assert.match(prep, /service-model\.bundle\.js/);
assert.match(prep, /PrimeAutoCareServiceModel/);
assert.match(packageJson.scripts.validate, /pac-service-creation-regression\.mjs/);

const requiredControlIds = [
  'PAC-BUTTON-HTML-NEW-BILL-CREATE-SERVICE', 'PAC-FORM-HTML-NEW-BILL-CREATE-SERVICE',
  'PAC-INPUT-HTML-NEW-BILL-SERVICE-NAME', 'PAC-SELECT-HTML-NEW-BILL-SERVICE-CATEGORY',
  'PAC-SELECT-HTML-NEW-BILL-SERVICE-VEHICLE-CLASS', 'PAC-INPUT-HTML-NEW-BILL-SERVICE-PRICE',
  'PAC-TEXTAREA-HTML-NEW-BILL-SERVICE-DESCRIPTION', 'PAC-SELECT-HTML-NEW-BILL-SERVICE-ACTIVE-STATUS',
  'PAC-INPUT-HTML-NEW-BILL-SERVICE-PRICE-CONFIRMATION', 'PAC-BUTTON-HTML-NEW-BILL-SERVICE-CANCEL',
  'PAC-BUTTON-HTML-NEW-BILL-SERVICE-SAVE'
];
const inventoryLines = inventory.trimEnd().split(/\r?\n/);
for (const id of requiredControlIds) {
  assert.ok(inventory.includes(id), 'missing audit control ' + id);
  const rows = inventoryLines.filter(line => line.startsWith(id + ',') || line.startsWith('"'+id+'",'));
  assert.equal(rows.length, 1, 'service control must have exactly one stable audit row: ' + id);
  assert.ok(rows[0].includes('NOT TESTED'), 'service control must remain unaccepted until actual platform testing: ' + id);
}
assert.equal(new Set(inventoryLines.slice(1).map(line => line.split(',')[0].replace(/^"|"$/g, ''))).size,
  inventoryLines.length - 1, 'control IDs must be unique after legacy collision correction');

function makeCommitHarness({ role = 'owner', online = true, localSave = true, cloudAck = true } = {}) {
  const scope = { db: { services: [{ id: 'transient' }] }, navigator: { onLine: online } };
  scope.window = { WashDeskCloud: {
    getWorkspace: () => ({ workspace_id: 'workspace-test', role }),
    cancelPendingPush() {}, schedulePush() {}, syncNow: async () => cloudAck
  } };
  scope.restoreDatabase = snapshot => { scope.db = JSON.parse(snapshot); };
  scope.save = () => localSave;
  scope.notify = () => {};
  const runner = new Function('scope', 'with(scope){' + commitFlow + ';return commitOwnerServiceMutation;}');
  return { scope, run: runner(scope), snapshot: JSON.stringify({ services: [] }) };
}
{
  const harness = makeCommitHarness();
  assert.equal((await harness.run(harness.snapshot, 'New Bill service')).ok, true);
}
for (const options of [{ role: 'staff' }, { online: false }, { localSave: false }, { cloudAck: false }]) {
  const harness = makeCommitHarness(options);
  const result = await harness.run(harness.snapshot, 'New Bill service');
  assert.equal(result.ok, false);
  assert.deepEqual(harness.scope.db, { services: [] }, 'failed service save must restore the prior local snapshot');
}
console.log('PASS: UNIT-020 New Bill service model, normalized duplicate guard, price approval, stable service ID, vehicle applicability, inactive guard, invoice snapshot immutability, draft-preserving modal, Owner-online commit and rollback.');
