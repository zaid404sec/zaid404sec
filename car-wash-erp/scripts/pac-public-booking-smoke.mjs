import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const booking = await readFile(new URL('../website/booking/index.html', import.meta.url), 'utf8');
const api = booking.match(/const API='([^']+)'/)?.[1];
const publicKey = booking.match(/const PUBLIC_KEY='([^']+)'/)?.[1];
assert.ok(api, 'booking API endpoint is configured');
assert.ok(publicKey, 'public Supabase key is configured');

const origin = 'https://prime-auto-care-sigma.vercel.app';
async function request(action, payload = {}) {
  const response = await fetch(api, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: publicKey,
      Origin: origin
    },
    body: JSON.stringify({ action, slug: 'prime-auto-care', ...payload })
  });
  const data = await response.json().catch(() => ({}));
  assert.equal(response.status, 200, `${action} returned HTTP ${response.status}: ${data.error || data.message || 'no detail'}`);
  assert.equal(response.headers.get('access-control-allow-origin'), origin, 'production booking origin is allowed by CORS');
  return data;
}

const config = await request('public-config');
assert.ok(Array.isArray(config.services) && config.services.length > 0, 'public booking services are returned');
assert.ok(Array.isArray(config.vehicle_types) && config.vehicle_types.length > 0, 'public vehicle categories are returned');
assert.ok(config.settings?.opening_time && config.settings?.closing_time, 'business booking hours are returned');

const today = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit'
}).format(new Date());
const date = new Date(today + 'T00:00:00Z');
date.setUTCDate(date.getUTCDate() + 1);
const bookingDate = date.toISOString().slice(0, 10);
const availability = await request('availability', {
  date: bookingDate,
  service_type: config.services[0].name
});
assert.ok(Array.isArray(availability.available_slots), 'live booking availability returns a slot list');

console.log(`Public booking smoke test passed: ${config.services.length} services, ${config.vehicle_types.length} vehicle types, ${availability.available_slots.length} slots for ${bookingDate}. No booking record was created.`);
