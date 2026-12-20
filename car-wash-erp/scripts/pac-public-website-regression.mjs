import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const site = await readFile(new URL('../website/index.html', import.meta.url), 'utf8');
const booking = await readFile(new URL('../website/booking/index.html', import.meta.url), 'utf8');
const theme = await readFile(new URL('../website/pac-public-uiux.css', import.meta.url), 'utf8');
const preview = await readFile(new URL('../website/pac-wash-preview.js', import.meta.url), 'utf8');
const scene = await readFile(new URL('../website/pac-3d-scene.js', import.meta.url), 'utf8');

assert.match(site, /id="pac-site-3d"/, 'home page keeps its interactive 3D hero stage');
assert.match(booking, /id="pac-booking-3d"/, 'booking page keeps its 3D hero stage');
assert.match(site, /id="experience"/, 'home page keeps a dedicated wash experience section');
assert.match(site, /data-pac-wash-preview/, 'wash experience panel is present');
assert.match(site, /data-pac-finish="regular"/, 'Regular Wash preview control is present');
assert.match(site, /data-pac-finish="foam"/, 'Foam Wash preview control is present');
assert.match(site, /data-pac-finish="wax"/, 'Wax & Shine preview control is present');
assert.match(site, /pac-wash-preview\.js/, 'interactive wash preview controller is loaded');
assert.match(preview, /aria-pressed/, 'wash options expose accessible selected state');
assert.match(preview, /encodeURIComponent\(item\.service\)/, 'selected service is carried into the booking URL');
assert.match(theme, /\.hero h1\{color:#fff!important/, 'hero heading has an explicit high-contrast white colour');
assert.match(theme, /\.service\{min-height:164px!important/, 'service cards use compact content-led sizing');
assert.match(scene, /procedural-suv-v1/, 'existing home/booking 3D engine source remains available');

for (const endpoint of ['public-config','availability','create-public']) {
  assert.ok(booking.includes(endpoint), 'live booking API endpoint remains present: '+endpoint);
}
assert.match(booking, /formSubmitting/, 'booking duplicate-submit guard remains present');
assert.match(booking, /PENDING until Prime Auto Care confirms/i, 'booking pending-confirmation message remains present');
assert.match(site, /wash-enquiry-form/, 'WhatsApp enquiry form remains present');
assert.match(site, /public-reviews/, 'Google review integration remains present');
assert.match(site, /quick-book-link/, 'quick wash planner remains present');

console.log('PASS: hero contrast, compact service cards, interactive wash preview, 3D hero, booking APIs, duplicate guard, pending state, WhatsApp, reviews and quick planner are preserved.');
