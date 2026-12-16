import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const app=await readFile(new URL('../index.html',import.meta.url),'utf8');
const site=await readFile(new URL('../website/index.html',import.meta.url),'utf8');
const booking=await readFile(new URL('../website/booking/index.html',import.meta.url),'utf8');
const scene=await readFile(new URL('../website/pac-3d-scene.js',import.meta.url),'utf8');
const api=await readFile(new URL('../supabase/functions/booking-api/index.ts',import.meta.url),'utf8');
const pkg=JSON.parse(await readFile(new URL('../package.json',import.meta.url),'utf8'));

assert.equal(pkg.version,'2.22.1','package version');
assert.match(app,/openingTime:'08:30',closingTime:'19:30'/,'new workspaces use confirmed hours');
assert.match(app,/function vehicleIsTaxi\(vehicle\)\{return \/taxi\|commercial\|fleet\|transport\|traveller/,'commercial/fleet categories are excluded from taxi classification');
assert.match(app,/function vehicleIsPrivate\(vehicle\)/,'private vehicle classification exists');
assert.match(app,/const PAC_LOYALTY_WASH_NAMES=new Set\(\['regular wash','foam wash','wax & shine','outside wash'\]\)/,'loyalty applies to wash services only');
assert.match(app,/function vehicleLoyaltySummary\(vehicleId,customerId,vehicleNumber\)/,'customer/vehicle loyalty summary exists');
assert.match(app,/inv\.customerId===customerId/,'loyalty requires the same customer');
assert.match(app,/normalizeVehicleNumber\(inv\.vehicleNumber\|\|''\)===reg/,'loyalty requires exact normalized vehicle registration');
assert.match(app,/paid\(inv\)>=Number\(inv\.grandTotal\|\|0\)-0\.009/,'only completely paid invoices count');
assert.match(app,/availableRewards:Math\.max\(0,Math\.floor\(paidWashCount\/4\)-redeemedCount\)/,'four paid washes earn one reward, net of redemptions');
assert.match(app,/db\.settings\?\.loyaltyProgram\?\.enabled!==false/,'Owner loyalty setting can disable the offer');
assert.match(app,/id="pac-loyalty-settings-form"/,'Owner settings UI for loyalty exists');
assert.match(app,/loyaltyRewardEarned/,'earned reward stored on qualifying invoices');
assert.doesNotMatch(app,/visitsBefore%5===4|visitCount%5===4/,'obsolete 5th-visit counting formula removed');

assert.match(site,/id="pac-vehicle-card"/,'public site uses the owner-supplied cinematic vehicle showcase');
assert.match(site,/data-pac-view="front"/,'public site supports switching to the owner-supplied front vehicle angle');
assert.match(site,/pac-range-rover-hero\.webp/,'public site loads the owner-supplied studio vehicle image');
assert.match(site,/pac-range-rover-front\.webp/,'public site loads the owner-supplied front vehicle image');
assert.match(site,/rotateY\(/,'vehicle photo stage has responsive CSS 3D depth interaction');
assert.match(site,/href="\.\/booking\/"/,'public site booking CTA stays on the same deployment');
assert.doesNotMatch(site,/prime-auto-care-sigma\.vercel\.app\/booking/,'preview navigation does not jump back to production');
assert.doesNotMatch(site,/pac-3d-scene\.js/,'low-detail procedural car scene is not loaded on the public site');
assert.match(app,/class="pac-dashboard-art"/,'WashDesk dashboard includes the premium 3D vehicle treatment');
assert.match(site,/"opens":"08:30","closes":"19:30"/,'public structured opening hours');
assert.doesNotMatch(site,/PPF|paint protection film/i,'excluded service must not appear on the public website');
assert.match(site,/cutting polish, rubbing polish or detailing/,'interior and polishing enquiries remain quote-only');
assert.match(booking,/pac-range-rover-hero\.webp/,'booking portal shares the owner-supplied cinematic vehicle image');
assert.match(booking,/mask-image:linear-gradient/,'booking hero uses a responsive cinematic image mask');
assert.doesNotMatch(booking,/pac-3d-scene\.js/,'booking portal does not load the old procedural vehicle scene');
assert.match(booking,/08:30 AM – 07:30 PM/,'booking shows confirmed hours');
assert.match(booking,/function updatePriceEstimate\(\)/,'booking has rate estimate logic');
assert.match(booking,/updateSummary\(\);updatePriceEstimate\(\);if\(\$\('service_type'\)\.value\)void refreshSlots\(\)/,'booking prefill updates price estimate');
assert.match(booking,/Specialist care enquiries/,'quote-only services use a separate enquiry');
assert.doesNotMatch(booking,/PPF|paint protection film/i,'excluded service must not appear on the booking page');

assert.match(scene,/three@0\.160\.0/,'3D engine pinned');
assert.match(scene,/buildSUV|Sculpted SUV side profile/,'3D scene builds a custom SUV rather than a flat card');
assert.match(scene,/dirtGroup/,'3D scene includes the dirty-arrival state');
assert.match(scene,/foamGroup/,'3D scene includes the foam-wash state');
assert.match(scene,/readProgress/,'wash transformation is controlled by scroll progress');
assert.match(scene,/prefers-reduced-motion/,'reduced motion supported');
assert.match(scene,/navigator\.connection\?\.saveData/,'data saver respected');
assert.match(scene,/new IntersectionObserver/,'3D scene is lazy loaded');
assert.match(scene,/catch\(error\).*pac-3d-fallback/s,'fallback retained when WebGL or CDN fails');

assert.match(api,/'Private Car': \{ 'Regular Wash': 250, 'Foam Wash': 350, 'Wax & Shine': 450, 'Outside Wash': 150 \}/,'private 5-seater price guide');
assert.match(api,/'Private SUV': \{ 'Regular Wash': 300, 'Foam Wash': 400, 'Wax & Shine': 500, 'Outside Wash': 200 \}/,'private 7-seater price guide');
assert.match(api,/'Taxi': \{ 'Regular Wash': 250 \}/,'taxi regular price only');
assert.match(api,/'Commercial Transport \/ Traveller': \{ 'Regular Wash': 250 \}/,'commercial regular price only');
assert.match(api,/price_guide: priceGuide/,'booking API publishes price guide');
assert.match(api,/settings\.opening_time \|\| '08:30'/,'booking slot opening default');
assert.match(api,/settings\.closing_time \|\| '19:30'/,'booking slot closing default');
assert.match(api,/digits\.length > 15/,'international mobile number maximum');
assert.match(api,/digits\.startsWith\('00'\)/,'international 00 prefix normalisation');

console.log('PASS: Prime Auto Care 2.22.0 release checks — version, hours, private 4+1 loyalty, business exclusion, 3D public/booking sites, quote-only services and confirmed API prices.');
