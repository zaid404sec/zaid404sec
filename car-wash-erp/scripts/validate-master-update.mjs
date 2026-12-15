import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { normalizePhoneToE164, normalizePhoneDigits } from '../src/phone-utils.js';
import { classifyPlateCandidate, extractRegistrationCandidates, describePlateCandidates } from '../src/plate-utils.js';
import { countLoyaltyVisits, isEligiblePrivateVehicle, loyaltyFreeWashDue } from '../src/loyalty.js';

const root = new URL('../', import.meta.url);
const read = async path => readFile(new URL(path, root), 'utf8');

// Phone normalization: local Indian input remains compatible; global numbers
// require or receive an explicit country calling code and normalize to E.164.
assert.equal(normalizePhoneToE164('7777970261'), '+917777970261');
assert.equal(normalizePhoneToE164('+91 77779 70261'), '+917777970261');
assert.equal(normalizePhoneToE164('00971 50 123 4567'), '+971501234567');
assert.equal(normalizePhoneToE164('+61 412 345 678'), '+61412345678');
assert.equal(normalizePhoneDigits('+971 50 123 4567'), '971501234567');
assert.throws(() => normalizePhoneToE164('12345'), /valid international mobile number/i);

// Plate candidates: India, Bharat series, UAE/Dubai-style and generic plates.
assert.equal(classifyPlateCandidate('GJ05AB1234').jurisdiction, 'India');
assert.equal(classifyPlateCandidate('22BH1234AB').jurisdiction, 'India');
assert.equal(classifyPlateCandidate('D12345').jurisdiction, 'UAE / Dubai possible');
assert.equal(classifyPlateCandidate('AB123CD').jurisdiction, 'Other / unclassified');
assert.ok(classifyPlateCandidate('D12345').patternScore > 0);
const candidates = extractRegistrationCandidates('Registration: GJ05AB1234\nUAE plate: D 12345');
assert.ok(candidates.includes('GJ05AB1234'), 'Indian plate should be extracted from mixed OCR text');
assert.ok(candidates.includes('D12345'), 'UAE-style plate should be extracted from mixed OCR text');
assert.ok(describePlateCandidates(candidates).every(item => item.requiresHumanConfirmation));

// 4+1 loyalty: only fully-paid wash invoices for the exact private customer
// and vehicle count. Detailing, partial payments, other plates/customers and
// manually complimentary invoices do not earn or redeem loyalty.
const serviceCatalog = [
  {id:'regular',name:'Regular Wash',category:'Wash'},
  {id:'interior',name:'Interior Cleaning',category:'Interior'},
  {id:'engine',name:'Engine Cleaning',category:'Engine'},
  {id:'polish',name:'Car Polishing',category:'Polishing'}
];
const paidWashInvoices = Array.from({length:4},(_,i)=>({
  id:'wash-'+i,customerId:'customer-A',vehicleId:'vehicle-A',
  vehicleNumber:'GJ05AB1234',grandTotal:250,complimentary:false,
  lines:[{kind:'service',refId:'regular',name:'Regular Wash',amount:250}]
}));
const paidWashPayments = paidWashInvoices.map(invoice=>({invoiceId:invoice.id,amount:250}));
const nonQualifyingInvoices = [
  {id:'partial',customerId:'customer-A',vehicleId:'vehicle-A',vehicleNumber:'GJ05AB1234',grandTotal:250,lines:[{kind:'service',refId:'regular',name:'Regular Wash'}]},
  {id:'interior-paid',customerId:'customer-A',vehicleId:'vehicle-A',vehicleNumber:'GJ05AB1234',grandTotal:900,lines:[{kind:'service',refId:'interior',name:'Interior Cleaning'}]},
  {id:'engine-paid',customerId:'customer-A',vehicleId:'vehicle-A',vehicleNumber:'GJ05AB1234',grandTotal:500,lines:[{kind:'service',refId:'engine',name:'Engine Cleaning'}]},
  {id:'polish-paid',customerId:'customer-A',vehicleId:'vehicle-A',vehicleNumber:'GJ05AB1234',grandTotal:800,lines:[{kind:'service',refId:'polish',name:'Car Polishing'}]},
  {id:'other-customer',customerId:'customer-B',vehicleId:'vehicle-A',vehicleNumber:'GJ05AB1234',grandTotal:250,lines:[{kind:'service',refId:'regular',name:'Regular Wash'}]},
  {id:'other-vehicle',customerId:'customer-A',vehicleId:'vehicle-B',vehicleNumber:'GJ05CD5678',grandTotal:250,lines:[{kind:'service',refId:'regular',name:'Regular Wash'}]},
  {id:'manual-free',customerId:'customer-A',vehicleId:'vehicle-A',vehicleNumber:'GJ05AB1234',grandTotal:0,complimentary:true,loyaltyFreeService:false,lines:[{kind:'service',refId:'regular',name:'Regular Wash'}]}
];
const countBeforeRedemption=countLoyaltyVisits({
  invoices:[...paidWashInvoices,...nonQualifyingInvoices],
  payments:[...paidWashPayments,{invoiceId:'partial',amount:100},{invoiceId:'interior-paid',amount:900},{invoiceId:'engine-paid',amount:500},{invoiceId:'polish-paid',amount:800},{invoiceId:'other-customer',amount:250},{invoiceId:'other-vehicle',amount:250}],
  serviceCatalog,customerId:'customer-A',vehicleId:'vehicle-A',vehicleNumber:'GJ05AB1234'
});
assert.equal(countBeforeRedemption,4,'only four fully-paid same-customer/same-vehicle wash bills count');
assert.equal(loyaltyFreeWashDue(countBeforeRedemption),true,'four paid washes earn the fifth wash');
const redeemedInvoice={id:'free-5',customerId:'customer-A',vehicleId:'vehicle-A',vehicleNumber:'GJ05AB1234',grandTotal:0,complimentary:true,loyaltyFreeService:true,lines:[{kind:'service',refId:'regular',name:'Regular Wash'}]};
const countAfterRedemption=countLoyaltyVisits({
  invoices:[...paidWashInvoices,...nonQualifyingInvoices,redeemedInvoice],
  payments:paidWashPayments,serviceCatalog,customerId:'customer-A',vehicleId:'vehicle-A',vehicleNumber:'GJ05AB1234'
});
assert.equal(countAfterRedemption,5,'a true free-wash redemption advances the cycle');
assert.equal(loyaltyFreeWashDue(countAfterRedemption),false,'a free wash cannot be redeemed repeatedly');
assert.equal(loyaltyFreeWashDue(9),true,'the next free wash is due after four further paid washes');
assert.equal(isEligiblePrivateVehicle({id:'private',type:'Private Car',freeServiceEnabled:true},{private:true,taxi:false}),true);
assert.equal(isEligiblePrivateVehicle({id:'taxi',type:'Taxi',freeServiceEnabled:true},{private:false,taxi:true}),false);
assert.equal(isEligiblePrivateVehicle({id:'mixed',type:'Private SUV',freeServiceEnabled:true},{private:true,taxi:true}),false);
assert.equal(isEligiblePrivateVehicle({id:'disabled',type:'Private Car',freeServiceEnabled:false},{private:true,taxi:false}),false);

// Business scope and safety: public surfaces and booking API must never advertise PPF.
for (const path of [
  'index.html',
  'website/index.html',
  'website/booking/index.html',
  'supabase/functions/booking-api/index.ts',
]) {
  const source = await read(path);
  assert.doesNotMatch(source, /\bPPF\b|paint protection film|film installation/i, path + ' must exclude PPF');
}

const app = await read('index.html');
const bookingApi = await read('supabase/functions/booking-api/index.ts');
const publicSite = await read('website/index.html');
const bookingSite = await read('website/booking/index.html');
const vehicle3d = await read('website/vehicle-3d.js');
assert.match(app, /phone-utils\.bundle\.js/, 'Android and Windows app must load the bundled E.164 phone helper');
assert.match(app, /loyalty\.bundle\.js/, 'Android and Windows app must load the paid-wash loyalty engine');
assert.match(app, /line-quote-rate-wrap/, 'Billing must expose the approved quote input for quote-only services');
assert.match(app, /Interior Cleaning.*Engine Cleaning.*Car Polishing/s, 'In-app booking options must include the added wash/detailing scope');
for (const service of ['Interior Cleaning', 'Engine Cleaning', 'Car Polishing']) {
  assert.ok(bookingApi.includes(service), service + ' must exist in the server booking catalogue');
  assert.ok(publicSite.includes(service), service + ' must be listed on the public website');
  assert.ok(bookingSite.includes('quote_required'), 'Booking UI must visibly distinguish quote-based service items');
}
assert.match(bookingSite, /phone-country/, 'Booking portal must offer country calling-code selection');
assert.match(publicSite, /enq-country/, 'Public enquiry must offer country calling-code selection');
assert.match(publicSite, /pac-premium\.css/, 'Public website must load the shared premium surface system');
assert.match(bookingSite, /pac-premium\.css/, 'Booking site must load the shared premium surface system');
console.log('Master update utility checks passed: E.164 phone normalization, international plate candidates, private 4+1 paid-wash loyalty, quote-based services and PPF exclusion.');
