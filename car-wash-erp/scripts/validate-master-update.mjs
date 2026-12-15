import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { normalizePhoneToE164, normalizePhoneDigits } from '../src/phone-utils.js';
import { classifyPlateCandidate, extractRegistrationCandidates, describePlateCandidates } from '../src/plate-utils.js';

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
assert.match(app, /phone-utils\.bundle\.js/, 'Android and Windows app must load the bundled E.164 phone helper');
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
console.log('Master update utility checks passed: E.164 phone normalization, plate candidates with human confirmation, quote-based services and PPF exclusion.');
