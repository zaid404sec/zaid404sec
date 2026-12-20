import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const site = await readFile(new URL('../website/index.html', import.meta.url), 'utf8');
const booking = await readFile(new URL('../website/booking/index.html', import.meta.url), 'utf8');
const theme = await readFile(new URL('../website/pac-public-uiux.css', import.meta.url), 'utf8');
const preview = await readFile(new URL('../website/pac-wash-preview.js', import.meta.url), 'utf8');
const scene = await readFile(new URL('../website/pac-3d-scene.js', import.meta.url), 'utf8');

function propertyValue(html, property) {
  const line = html.split(/\r?\n/).find(item => item.includes('property="' + property + '"'));
  const match = line?.match(/content="([^"]+)"/);
  return match?.[1] || '';
}
function canonicalValue(html) {
  const match = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/);
  return match?.[1] || '';
}

// Social crawlers must get correct page-specific metadata from the initial HTML.
const mainCanonical = canonicalValue(site);
const bookingCanonical = canonicalValue(booking);
const mainOgUrl = propertyValue(site, 'og:url');
const bookingOgUrl = propertyValue(booking, 'og:url');
assert.equal(mainCanonical, 'https://prime-auto-care-sigma.vercel.app/', 'main page canonical uses the official production URL');
assert.equal(bookingCanonical, 'https://prime-auto-care-sigma.vercel.app/booking/', 'booking canonical uses its own official production URL');
assert.equal(mainOgUrl, mainCanonical, 'main Open Graph URL matches its canonical URL');
assert.equal(bookingOgUrl, bookingCanonical, 'booking Open Graph URL matches its canonical URL');
assert.notEqual(mainOgUrl, bookingOgUrl, 'main and booking pages have distinct Open Graph URLs');
assert.equal(propertyValue(site, 'og:title'), 'Prime Auto Care | Professional Car Care in Surat', 'main page has the approved social title');
assert.equal(propertyValue(booking, 'og:title'), 'Book Your Car Wash | Prime Auto Care', 'booking page has a dedicated social title');
for (const [name, html] of [['main', site], ['booking', booking]]) {
  assert.ok(propertyValue(html, 'og:description').length > 30, name + ' page has an Open Graph description');
  assert.match(propertyValue(html, 'og:image'), /^https:\/\//, name + ' page uses a public HTTPS share image');
  assert.equal(propertyValue(html, 'og:image:type'), 'image/jpeg', name + ' page declares the image MIME type');
  assert.ok(propertyValue(html, 'og:image:alt').length > 10, name + ' page provides accessible image text');
  assert.match(html, /name="twitter:card" content="summary_large_image"/, name + ' page declares a large Twitter/X preview');
  assert.match(html, /name="twitter:image:alt"/, name + ' page provides Twitter/X image alt text');
}
assert.match(booking, /Your request remains pending until our team confirms it/i, 'booking preview never implies an automatically confirmed appointment');

// Existing website experience and customer workflows must stay in place.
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
  assert.ok(booking.includes(endpoint), 'live booking API endpoint remains present: ' + endpoint);
}
assert.match(booking, /formSubmitting/, 'booking duplicate-submit guard remains present');
assert.match(booking, /PENDING until Prime Auto Care confirms/i, 'booking pending-confirmation message remains present');
assert.match(site, /wash-enquiry-form/, 'WhatsApp enquiry form remains present');
assert.match(site, /public-reviews/, 'Google review integration remains present');
assert.match(site, /quick-book-link/, 'quick wash planner remains present');

console.log('PASS: main and booking Open Graph metadata, canonical URLs, page-specific titles, safe pending-booking wording, hero contrast, wash preview, 3D hero, booking APIs, duplicate guard, WhatsApp, reviews and quick planner are preserved.');
