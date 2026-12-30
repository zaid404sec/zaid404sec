import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const site = await readFile(new URL('../website/index.html', import.meta.url), 'utf8');
const booking = await readFile(new URL('../website/booking/index.html', import.meta.url), 'utf8');
const theme = await readFile(new URL('../website/pac-public-uiux.css', import.meta.url), 'utf8');
const preview = await readFile(new URL('../website/pac-wash-preview.js', import.meta.url), 'utf8');
const scene = await readFile(new URL('../website/pac-3d-scene.js', import.meta.url), 'utf8');
const leadCapture = await readFile(new URL('../website/pac-lead-capture.js', import.meta.url), 'utf8');
const leadCaptureEdge = await readFile(new URL('../supabase/functions/lead-capture/index.ts', import.meta.url), 'utf8');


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
assert.match(site, /data-pac-finish="regular"/, 'Professional Car Washing preview control is present');
assert.match(site, /Professional Car Washing/, 'home service list shows approved main service');
assert.match(site, /Premium Foam Wash/, 'home service list shows approved foam service');
assert.match(site, /Wax &amp; Shine Treatment/, 'home service list shows approved shine service');
assert.match(site, /Tyre &amp; Rim Cleaning/, 'home page lists the approved tyre and rim enquiry label');
assert.match(site, /Additional Services &amp; Supplies/, 'home page lists the approved additional service and supplies label');
assert.match(site, /value="Regular Wash"/, 'homepage form preserves original booking API service key');
assert.match(site, /data-pac-finish="foam"/, 'Premium Foam Wash preview control is present');
assert.match(site, /data-pac-finish="wax"/, 'Wax & Shine Treatment preview control is present');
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
assert.match(booking, /Tyre &amp; Rim Cleaning/, 'booking page names the tyre and rim enquiry without inventing a slot or rate');
assert.match(booking, /Additional Services &amp; Supplies/, 'booking page names additional supplies as enquiry-only');
assert.doesNotMatch(booking, /value="(Tyre & Rim Cleaning|Additional Services &amp; Supplies)"/, 'quote/enquiry-only service groups are not added as standard booking options');
assert.match(site, /wash-enquiry-form/, 'WhatsApp enquiry form remains present');
assert.match(site, /public-reviews/, 'Google review integration remains present');
assert.match(site, /quick-book-link/, 'quick wash planner remains present');

// Secure CRM lead capture is wired without replacing the existing customer
// flows. Public pages contain no service-role credential or integration token.
assert.ok(leadCapture.includes("doc.querySelector('meta[name=\"pac-supabase-url\"]')") && leadCapture.includes('root.PAC_SUPABASE_URL'),'browser helper reads the environment-specific Supabase URL from page configuration');
assert.ok(leadCapture.includes("return base+'/functions/v1/lead-capture';"),'browser helper posts only to the dedicated lead-capture Edge Function beneath the configured project URL');
const allowedHostPattern = String.raw`/^https:\/\/[a-z0-9-]+\.supabase\.co$/i`;
assert.ok(leadCapture.includes(allowedHostPattern),'browser helper restricts CRM requests to HTTPS Supabase project hosts');
assert.doesNotMatch(leadCapture,/jkjudmkqaebrgllemris/,'browser helper does not hard-code a project-specific backend URL');
assert.match(leadCapture,/new Set\(\['Vercel_Main','Vercel_Booking'\]\)/,'browser helper accepts only validated website source names');
assert.doesNotMatch(leadCapture,/SUPABASE_SERVICE_ROLE_KEY|service_role|PAC_AGENT_WEBHOOK_SECRET/i,'browser helper contains no server-only secret');
assert.match(leadCapture,/turnstile_token:token/,'browser lead requests include Cloudflare Turnstile proof');
assert.match(leadCapture,/credentials:'omit'/,'browser lead capture never forwards ambient user cookies');
assert.match(leadCapture,/whatsapp_opt_in:optIn/,'marketing consent is transmitted as an explicit boolean');
assert.match(leadCapture,/if\(!token\)throw new Error/,'browser lead capture fails closed when Turnstile is not configured');
assert.match(site,/id="wash-enquiry-form" data-pac-lead-form/,'main enquiry form is registered for lead capture');
assert.match(site,/name="whatsapp_opt_in" type="checkbox"/,'main enquiry WhatsApp consent is optional and unchecked by default');
assert.match(site,/data-pac-turnstile-host/,'main enquiry form has a Turnstile widget host');
assert.match(site,/name="email" type="email"/,'main enquiry can optionally collect an email address');
const mainEnquiryHandler=site.slice(site.indexOf("document.getElementById('wash-enquiry-form')"),site.indexOf("document.getElementById('wash-enquiry-form')")+5000);
assert.ok(mainEnquiryHandler.indexOf("window.open('https://wa.me/")>=0 && mainEnquiryHandler.indexOf('captureLead(')>mainEnquiryHandler.indexOf("window.open('https://wa.me/"),'main page opens the existing WhatsApp enquiry synchronously before optional CRM capture');
assert.match(booking,/id="booking-form" data-pac-lead-form/,'public booking form is registered for CRM capture');
assert.match(booking,/name="email" type="email"/,'public booking optionally captures a customer email');
assert.match(booking,/name="whatsapp_opt_in" type="checkbox"/,'public booking WhatsApp marketing consent is optional and unchecked by default');
assert.match(booking,/data-pac-turnstile-host/,'public booking has a Turnstile widget host');
assert.match(booking,/captureBookingAfterSuccess\(b,/,'public booking lead is captured only after an accepted booking response');
assert.ok(booking.indexOf("const b=result.booking||{};")<booking.indexOf('captureBookingAfterSuccess(b,'),'booking lead capture runs after the server returns its booking object');
assert.match(booking,/This request was just submitted[\s\S]*?captureBookingAfterSuccess/,'a duplicate-session retry can retry only the CRM lead upsert without creating another booking');
assert.match(leadCaptureEdge,/const allowedSources=new Set\(\['Vercel_Main','Vercel_Booking'\]\)/,'server lead capture accepts only the two Vercel sources');
assert.match(leadCaptureEdge,/verifyTurnstile\(/,'server validates Cloudflare Turnstile');
assert.match(leadCaptureEdge,/SUPABASE_SERVICE_ROLE_KEY/,'server uses its private service-role credential rather than exposing public write access');
assert.match(leadCaptureEdge,/marketing_leads/,'server writes leads to the Owner workspace CRM table');
assert.match(leadCaptureEdge,/23505/,'concurrent repeat website enquiries reconcile against the unique workspace-phone key');
new Function(leadCapture);

console.log('PASS: main and booking Open Graph metadata, 3D UX, booking APIs and duplicate guard; secure lead capture wiring, optional consent, Turnstile gating, server-side dedupe and preserved manual WhatsApp enquiry.');
