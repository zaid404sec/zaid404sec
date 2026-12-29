import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const [html, packageJson] = await Promise.all([
  readFile(new URL('index.html', root), 'utf8'),
  readFile(new URL('package.json', root), 'utf8').then(JSON.parse)
]);

const publicBookingUrl = 'https://prime-auto-care-sigma.vercel.app/booking/';
assert.match(html, /const PUBLIC_BOOKING_URL\s*=\s*window\.PAC_PUBLIC_BOOKING_URL\s*\|\|\s*['"]https:\/\/prime-auto-care-sigma\.vercel\.app\/booking\/['"]/,
  'the public booking URL is declared before the Bookings renderer runs');
assert.match(html, /function setPage\(p\)[\s\S]*?render\(false\)/,
  'navigation renders the selected page instead of only changing the title');
assert.match(html, /function applyWorkspaceRoleNavigation\(\)[\s\S]*?catch\(error\)[\s\S]*?return false/,
  'a transient workspace-role lookup error cannot abort all page rendering');
assert.match(html, /function render\(preserveScroll=true\)[\s\S]*?try\{[\s\S]*?applyWorkspaceRoleNavigation\(\)[\s\S]*?const renderer=map\[page\]\|\|dashboard;[\s\S]*?el\.innerHTML=renderer\(\);[\s\S]*?el\.dataset\.page=page/,
  'the requested page is rendered through the selected renderer and its page identity is recorded after role checks');
assert.match(html, /diagnostics\.requestedPage=String\(page\|\|''\)[\s\S]*?diagnostics\.renderedPage=String\(el\.dataset\.page\|\|''\)/,
  'navigation diagnostics record requested and rendered page identity');
assert.match(html, /window\.PACSetPage=setPage/,
  'the Android dock can invoke the application navigation function directly');
assert.match(html, /el\.dataset\.page='error'/,
  'a failed render is not allowed to leave the previous page identity active');
assert.match(html, /if\(p==='bookings'\)void loadBookingCenter\(true\)/,
  'entering Bookings always refreshes the authoritative server list');
assert.match(html, /function bookingFilterStat[\s\S]*?data-booking-filter/,
  'Today, Awaiting Confirmation and Confirmed cards are interactive filters');
assert.match(html, /function applyBookingQuickFilter[\s\S]*?bookingState\.filters=filter==='today'[\s\S]*?loadBookingCenter\(true\)/,
  'booking status filters update the query and reload server records');
assert.match(html, /const map=\{[\s\S]*?bookings:bookings/,
  'Bookings remains registered in the shared page renderer');
assert.match(html, /catch\(error\)[\s\S]*?Unable to open this module[\s\S]*?data-action="retry-page"/,
  'a renderer failure is shown instead of silently leaving the previous module onscreen');
assert.match(html, /try\{wirePage\(\)\}catch\(error\)/,
  'page event-wiring errors are reported without silently losing all page controls');
assert.match(html, /if\(a==='retry-page'\)\{render\(false\);return\}/,
  'the visible retry control reruns the selected page renderer');
assert.match(html, /document\.getElementById\('nav'\)\.addEventListener\('click'/,
  'the side navigation is delegated through the stable navigation container');

// Execute the actual Bookings template with controlled dependencies. This catches
// ReferenceErrors during template evaluation that source-presence checks miss.
const start = html.indexOf('  function bookingFilterStat(');
const end = html.indexOf('\n  async function submitBookingFilterForm', start);
assert.ok(start >= 0 && end > start, 'the booking filter helper and complete Bookings page template are present');
const bookingTemplate = html.slice(start, end);
const makeBookings = new Function(
  'bookingState', 'today', 'navigator', 'esc', 'bookingDateLabel',
  'bookingStatusPill', 'empty', 'pageHead', 'stat', 'window', 'PUBLIC_BOOKING_URL',
  'encodeURIComponent',
  bookingTemplate + '\nreturn bookings;'
);
const renderBookings = makeBookings(
  {
    loaded: true, loading: false, attempted: true, error: '',
    bookings: [], authorisedDevices: [], deviceRequests: [], filters: {},
    settings: { opening_time: '08:00', closing_time: '19:00', slot_minutes: 30, slot_capacity: 1, horizon_days: 14, public_enabled: true },
    permissions: { is_owner: true, can_decide_bookings: true, notification_device_count: 0 }
  },
  () => '2026-12-29',
  { userAgent: 'PrimeAutoCareTest' },
  value => String(value ?? ''),
  () => '29 Dec 2026',
  status => String(status || 'pending'),
  (title, description) => '<div class="empty"><b>'+title+'</b>'+description+'</div>',
  (title, description, actions = '') => '<header>'+title+' '+description+' '+actions+'</header>',
  (label, value) => '<div>'+label+': '+value+'</div>',
  { WashDeskCloud: { getWorkspace: () => ({ role: 'owner' }) } },
  publicBookingUrl,
  encodeURIComponent
);
const rendered = renderBookings();
assert.match(rendered, /One appointment view/);
assert.match(rendered, /Waiting confirmation/);
assert.match(rendered, /Confirmed/);
assert.ok(rendered.includes(publicBookingUrl), 'the rendered Bookings panel links to the existing public booking page');
assert.match(rendered, /Booking device access/,
  'the rendered panel includes its booking-management controls');

assert.match(packageJson.scripts.validate, /pac-navigation-render-regression\.mjs/,
  'the runtime Bookings renderer regression is part of release validation');

// Audit every statically-declared data-action button against the central dispatcher.
// This specifically protects actions that previously rendered visibly but had no
// click handler, including new bill, add customer, add service, add product and expense.
const clickStart = html.indexOf("document.addEventListener('click',e=>{try{const row=e.target.closest('[data-booking-row]')");
const clickEnd = html.indexOf("document.getElementById('modal-close')", clickStart);
assert.ok(clickStart >= 0 && clickEnd > clickStart, 'the central application button dispatcher is present');
const clickDispatcher = html.slice(clickStart, clickEnd);
const staticActions = [...html.matchAll(/data-action=["']([^"']+)["']/g)]
  .map(match => match[1])
  .filter(action => !action.includes('${'));
const missingActions = [...new Set(staticActions)].filter(action =>
  !clickDispatcher.includes("'" + action + "'") && !clickDispatcher.includes('"' + action + '"')
);
assert.deepEqual(missingActions, [],
  'every statically-declared data-action button must reach the central click dispatcher');
assert.match(clickDispatcher, /try\{const row=e\.target\.closest\('\[data-booking-row\]'\)/,
  'the central click dispatcher catches and reports synchronous button failures');
assert.match(clickDispatcher, /if\(b\.dataset\.bookingFilter\)\{void applyBookingQuickFilter\(b\.dataset\.bookingFilter\);return\}/,
  'booking summary cards dispatch to their server-backed filter');
assert.match(clickDispatcher, /if\(b\.dataset\.selectBillCustomer\)\{selectBillCustomer\(b\.dataset\.selectBillCustomer\);return\}/,
  'New Bill customer search result buttons select the chosen customer');
for (const action of ['new-bill','add-customer','quick-customer','add-expense','add-product','add-service','clear-invoice-filter','close-modal']) {
  assert.ok(clickDispatcher.includes("'" + action + "'"), 'button action is explicitly dispatched: ' + action);
}
// Execute the real render() function with a minimal DOM and page registry.
const renderStart = html.indexOf('  function render(preserveScroll=true){');
const renderEnd = html.indexOf('  function canRenderRemoteUpdate(){', renderStart);
assert.ok(renderStart >= 0 && renderEnd > renderStart, 'shared render() implementation is available for runtime testing');
const renderSource = html.slice(renderStart, renderEnd);
const fakeApp = { innerHTML: '', dataset: {}, prepend(node) { this.prepended = node; }, querySelector() { return null; } };
const fakeDocument = {
  getElementById(id) { return id === 'app' ? fakeApp : null; },
  createElement() { return { setAttribute() {}, className: '', innerHTML: '' }; }
};
const pageRenderer = (name) => () => '<section data-rendered="'+name+'">'+name+'</section>';
const render = new Function(
  'page','document','window','applyWorkspaceRoleNavigation',
  'dashboard','billing','invoices','customers','crm','services','inventory','purchases','expenses','staff','reports','businessAssistant','aiMarketingCrm','bookings','offers','settings',
  'wirePage','remoteRenderPending','esc','requestAnimationFrame',
  renderSource+'; return render;'
)(
  'bookings', fakeDocument, {scrollX:0,scrollY:0}, () => {},
  pageRenderer('dashboard'),pageRenderer('billing'),pageRenderer('invoices'),pageRenderer('customers'),pageRenderer('crm'),pageRenderer('services'),pageRenderer('inventory'),pageRenderer('purchases'),pageRenderer('expenses'),pageRenderer('staff'),pageRenderer('reports'),pageRenderer('assistant'),pageRenderer('ai-marketing-crm'),pageRenderer('bookings'),pageRenderer('offers'),pageRenderer('settings'),
  () => {}, false, value => String(value ?? ''), () => {}
);
render(false);
assert.match(fakeApp.innerHTML, /data-rendered="bookings"/, 'selecting Bookings replaces dashboard content with the Bookings renderer');
assert.equal(fakeApp.dataset.page, 'bookings', 'rendered page identity follows the actual content');

console.log('PASS: Bookings renders, navigation failures are recoverable, and every static data-action button has a click-dispatch path.');
